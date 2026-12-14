import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, useAccount, useChainId, useDisconnect } from 'wagmi';
import { createAppKit } from '@reown/appkit/react';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import EthereumProvider from '@walletconnect/ethereum-provider';
import QRCode from 'qrcode';
import {
  createPublicClient,
  formatEther,
  http,
  isAddress,
  parseEther,
  toHex,
  verifyMessage,
  verifyTypedData,
  type Address,
  type Hex,
} from 'viem';
import { mainnet, sepolia, polygon, arbitrum, optimism, base, bsc, avalanche } from 'viem/chains';
import { APPKIT_NETWORKS, EVM_CHAINS, WELL_KNOWN_WALLETS, getChainMeta } from './networks';
import type {
  AddChainDraft,
  ConnectionTransport,
  DiscoveredWallet,
  EIP1193Provider,
  EIP6963ProviderInfo,
  RpcLogEntry,
  TxDraft,
  TypedDataPayload,
  WalletConnectionState,
} from './types';

const PROJECT_ID_STORAGE_KEY = 'modalforge_wc_project_id';
// Public demo WalletConnect / Reown Project ID fallback — user can override anytime in Engine Settings
const DEFAULT_PROJECT_ID = 'b56e18d47c72ab683b10814fe9495694';

const VIEM_CHAIN_MAP = {
  1: mainnet,
  11155111: sepolia,
  137: polygon,
  42161: arbitrum,
  10: optimism,
  8453: base,
  56: bsc,
  43114: avalanche,
} as const;

function getStoredProjectId(): string {
  try {
    return localStorage.getItem(PROJECT_ID_STORAGE_KEY) || DEFAULT_PROJECT_ID;
  } catch {
    return DEFAULT_PROJECT_ID;
  }
}

const queryClient = new QueryClient();

const initialProjectId = getStoredProjectId();

export const wagmiAdapter = new WagmiAdapter({
  networks: APPKIT_NETWORKS,
  projectId: initialProjectId,
});

// Initialize Reown AppKit headlessly as part of the Wallet Layer.
// Our custom modal UI drives connections directly rather than forcing Reown's default modal.
let appKitInstance: ReturnType<typeof createAppKit> | null = null;
try {
  appKitInstance = createAppKit({
    adapters: [wagmiAdapter],
    networks: APPKIT_NETWORKS,
    projectId: initialProjectId,
    metadata: {
      name: 'ModalForge Web3 Studio',
      description: 'Custom Web3 Wallet Modal & Client-Side Signing Engine',
      url: typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000',
      icons: [],
    },
    features: {
      analytics: false,
      email: false,
      socials: false,
    },
  });
} catch (err) {
  console.warn('Reown AppKit init notice:', err);
}

export interface Web3EngineContextValue {
  projectId: string;
  setProjectId: (id: string) => void;
  wallets: DiscoveredWallet[];
  connection: WalletConnectionState;
  rpcLogs: RpcLogEntry[];
  clearRpcLogs: () => void;
  refreshWallets: () => void;
  connectWallet: (wallet: DiscoveredWallet) => Promise<boolean>;
  connectWalletConnectQr: (deepLinkPrefix?: string) => Promise<void>;
  disconnect: () => Promise<void>;
  clearError: () => void;
  openReownAppKitFallback: () => void;
  // Client-side EIP-1193 / EIP-712 / JSON-RPC operations
  personalSign: (message: string) => Promise<Hex | null>;
  signTypedDataV4: (payload: TypedDataPayload) => Promise<Hex | null>;
  sendTransaction: (draft: TxDraft) => Promise<Hex | null>;
  switchChain: (chainId: number) => Promise<boolean>;
  addChain: (draft: AddChainDraft) => Promise<boolean>;
  refreshBalance: () => Promise<void>;
  // Drafts shared between preview modal and workbench
  signMessageDraft: string;
  setSignMessageDraft: (msg: string) => void;
  typedDataDraft: TypedDataPayload;
  setTypedDataDraft: (payload: TypedDataPayload) => void;
  txDraft: TxDraft;
  setTxDraft: (tx: TxDraft) => void;
  activeRpcMethod: 'personal_sign' | 'eth_signTypedData_v4';
  setActiveRpcMethod: (m: 'personal_sign' | 'eth_signTypedData_v4') => void;
  appKitReady: boolean;
}

const Web3EngineContext = createContext<Web3EngineContextValue | null>(null);

function makeLogId(): string {
  return `rpc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeRpcError(err: unknown): { message: string; code: number | null } {
  if (typeof err === 'object' && err !== null) {
    const e = err as { code?: number; message?: string; shortMessage?: string; details?: string };
    return {
      code: typeof e.code === 'number' ? e.code : null,
      message: e.shortMessage || e.message || e.details || 'Wallet request failed',
    };
  }
  return { code: null, message: String(err) };
}

function Web3EngineInner({ children }: { children: React.ReactNode }) {
  const [projectId, setProjectIdState] = useState<string>(initialProjectId);
  const [discoveredEip6963, setDiscoveredEip6963] = useState<DiscoveredWallet[]>([]);
  const [rpcLogs, setRpcLogs] = useState<RpcLogEntry[]>([]);
  const activeProviderRef = useRef<EIP1193Provider | null>(null);
  const wcProviderRef = useRef<InstanceType<typeof EthereumProvider> | null>(null);

  const wagmiAccount = useAccount();
  const wagmiChainId = useChainId();
  const { disconnectAsync: wagmiDisconnect } = useDisconnect();

  const [connection, setConnection] = useState<WalletConnectionState>({
    status: 'disconnected',
    address: null,
    chainId: null,
    balanceFormatted: null,
    balanceSymbol: 'ETH',
    walletName: null,
    walletIcon: null,
    transport: null,
    wcUri: null,
    wcQrDataUrl: null,
    errorMessage: null,
    errorCode: null,
    lastSignature: null,
    lastSignatureVerified: null,
    lastTxHash: null,
  });

  const [activeRpcMethod, setActiveRpcMethod] = useState<'personal_sign' | 'eth_signTypedData_v4'>('personal_sign');
  const [signMessageDraft, setSignMessageDraft] = useState<string>(
    'Authorize ModalForge Web3 Studio session.\nNonce: 849201\nChain: EVM Client-Side Signing'
  );
  const [typedDataDraft, setTypedDataDraft] = useState<TypedDataPayload>({
    domain: {
      name: 'ModalForge Protocol',
      version: '1',
      chainId: 1,
      verifyingContract: '0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC',
    },
    types: {
      Authorization: [
        { name: 'signer', type: 'address' },
        { name: 'action', type: 'string' },
        { name: 'nonce', type: 'uint256' },
      ],
    },
    primaryType: 'Authorization',
    message: {
      signer: '0x0000000000000000000000000000000000000000',
      action: 'Verify custom modal EIP-712 client-side signature',
      nonce: 1,
    },
  });
  const [txDraft, setTxDraft] = useState<TxDraft>({
    to: '0x000000000000000000000000000000000000dEaD',
    valueEth: '0.0001',
    dataHex: '0x',
  });

  const setProjectId = useCallback((id: string) => {
    const trimmed = id.trim() || DEFAULT_PROJECT_ID;
    setProjectIdState(trimmed);
    try {
      localStorage.setItem(PROJECT_ID_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
  }, []);

  const appendLog = useCallback((entry: RpcLogEntry) => {
    setRpcLogs((prev) => [entry, ...prev].slice(0, 40));
  }, []);

  const updateLog = useCallback((id: string, patch: Partial<RpcLogEntry>) => {
    setRpcLogs((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const clearRpcLogs = useCallback(() => setRpcLogs([]), []);

  // EIP-6963 Multi-Wallet Discovery
  const refreshWallets = useCallback(() => {
    if (typeof window === 'undefined') return;
    const foundMap = new Map<string, DiscoveredWallet>();

    const handleAnnounce = (event: Event) => {
      const customEvent = event as CustomEvent<{
        info: EIP6963ProviderInfo;
        provider: EIP1193Provider;
      }>;
      if (!customEvent.detail?.info || !customEvent.detail?.provider) return;
      const { info, provider } = customEvent.detail;
      foundMap.set(info.rdns || info.uuid, {
        id: info.rdns || info.uuid,
        name: info.name,
        icon: info.icon,
        rdns: info.rdns,
        kind: 'eip6963',
        installed: true,
        provider,
      });
      setDiscoveredEip6963(Array.from(foundMap.values()));
    };

    window.addEventListener('eip6963:announceProvider', handleAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    // Fallback check for legacy window.ethereum if EIP-6963 yields nothing
    setTimeout(() => {
      const win = window as unknown as { ethereum?: EIP1193Provider & { isMetaMask?: boolean; isCoinbaseWallet?: boolean; isRabby?: boolean } };
      if (foundMap.size === 0 && win.ethereum) {
        const legacyName = win.ethereum.isRabby
          ? 'Rabby Wallet'
          : win.ethereum.isCoinbaseWallet
          ? 'Coinbase Wallet'
          : win.ethereum.isMetaMask
          ? 'MetaMask'
          : 'Browser Injected Wallet';
        const matchedWellKnown = WELL_KNOWN_WALLETS.find((w) =>
          legacyName.toLowerCase().includes(w.name.split(' ')[0].toLowerCase())
        );
        foundMap.set('injected-legacy', {
          id: 'injected-legacy',
          name: legacyName,
          icon: matchedWellKnown?.icon || WELL_KNOWN_WALLETS[0].icon,
          rdns: matchedWellKnown?.rdns || 'window.ethereum',
          kind: 'injected',
          installed: true,
          provider: win.ethereum,
        });
        setDiscoveredEip6963(Array.from(foundMap.values()));
      }
      window.removeEventListener('eip6963:announceProvider', handleAnnounce);
    }, 150);
  }, []);

  useEffect(() => {
    refreshWallets();
  }, [refreshWallets]);

  // Build unified wallet catalog: installed EIP-6963 wallets first, then WalletConnect + mobile wallets
  const wallets = useMemo<DiscoveredWallet[]>(() => {
    const installedIds = new Set(discoveredEip6963.map((w) => w.rdns));
    const list: DiscoveredWallet[] = [...discoveredEip6963];

    for (const wk of WELL_KNOWN_WALLETS) {
      if (wk.id === 'walletconnect') {
        list.push({
          id: 'walletconnect-v2',
          name: 'WalletConnect v2',
          icon: wk.icon,
          rdns: wk.rdns,
          kind: 'walletconnect',
          installed: false,
          deepLinkPrefix: wk.deepLinkPrefix,
        });
      } else if (!installedIds.has(wk.rdns)) {
        list.push({
          id: wk.id,
          name: wk.name,
          icon: wk.icon,
          rdns: wk.rdns,
          kind: 'walletconnect',
          installed: false,
          deepLinkPrefix: wk.deepLinkPrefix,
        });
      }
    }
    return list;
  }, [discoveredEip6963]);

  // Fetch balance via Viem PublicClient or fallback EIP-1193 eth_getBalance
  const fetchBalance = useCallback(async (address: Address, chainId: number, provider?: EIP1193Provider | null) => {
    const meta = getChainMeta(chainId);
    const symbol = meta?.nativeCurrency.symbol || 'ETH';
    try {
      const viemChain = VIEM_CHAIN_MAP[chainId as keyof typeof VIEM_CHAIN_MAP];
      if (viemChain) {
        const client = createPublicClient({ chain: viemChain, transport: http() });
        const bal = await client.getBalance({ address });
        const formatted = Number(formatEther(bal)).toFixed(4);
        setConnection((prev) => ({ ...prev, balanceFormatted: formatted, balanceSymbol: symbol }));
        return;
      }
    } catch {
      // Fall back to provider RPC
    }

    if (provider) {
      try {
        const hexBal = (await provider.request({
          method: 'eth_getBalance',
          params: [address, 'latest'],
        })) as string;
        const wei = BigInt(hexBal || '0x0');
        const formatted = Number(formatEther(wei)).toFixed(4);
        setConnection((prev) => ({ ...prev, balanceFormatted: formatted, balanceSymbol: symbol }));
      } catch {
        setConnection((prev) => ({ ...prev, balanceFormatted: '0.0000', balanceSymbol: symbol }));
      }
    }
  }, []);

  const refreshBalance = useCallback(async () => {
    if (connection.address && connection.chainId) {
      await fetchBalance(connection.address, connection.chainId, activeProviderRef.current);
    }
  }, [connection.address, connection.chainId, fetchBalance]);

  // Keep EIP-712 signer field synced with connected account
  useEffect(() => {
    if (connection.address) {
      setTypedDataDraft((prev) => ({
        ...prev,
        domain: {
          ...prev.domain,
          chainId: connection.chainId || prev.domain.chainId,
        },
        message: {
          ...prev.message,
          signer: connection.address,
        },
      }));
    }
  }, [connection.address, connection.chainId]);

  // Sync if connected via Wagmi / Reown AppKit externally
  useEffect(() => {
    if (wagmiAccount.isConnected && wagmiAccount.address && connection.status !== 'connected') {
      const addr = wagmiAccount.address;
      const cid = wagmiChainId || 1;
      setConnection((prev) => ({
        ...prev,
        status: 'connected',
        address: addr,
        chainId: cid,
        walletName: wagmiAccount.connector?.name || 'AppKit Wallet',
        transport: 'wagmi-appkit',
        errorMessage: null,
        errorCode: null,
      }));
      fetchBalance(addr, cid, activeProviderRef.current);
    }
  }, [wagmiAccount.isConnected, wagmiAccount.address, wagmiAccount.connector?.name, wagmiChainId, connection.status, fetchBalance]);

  // Attach real EIP-1193 account and chain event listeners
  const attachProviderListeners = useCallback(
    (provider: EIP1193Provider, transport: ConnectionTransport) => {
      if (!provider.on) return;

      const onAccountsChanged = (accountsRaw: unknown) => {
        const accounts = Array.isArray(accountsRaw) ? (accountsRaw as string[]) : [];
        if (accounts.length === 0) {
          activeProviderRef.current = null;
          setConnection((prev) => ({
            ...prev,
            status: 'disconnected',
            address: null,
            chainId: null,
            balanceFormatted: null,
            walletName: null,
            walletIcon: null,
            transport: null,
          }));
          appendLog({
            id: makeLogId(),
            timestamp: new Date().toLocaleTimeString(),
            method: 'event:accountsChanged',
            params: [],
            status: 'approved',
            result: 'Disconnected by wallet',
          });
        } else {
          const nextAddr = accounts[0] as Address;
          setConnection((prev) => {
            if (prev.chainId) {
              fetchBalance(nextAddr, prev.chainId, provider);
            }
            return { ...prev, address: nextAddr, status: 'connected' };
          });
          appendLog({
            id: makeLogId(),
            timestamp: new Date().toLocaleTimeString(),
            method: 'event:accountsChanged',
            params: [nextAddr],
            status: 'approved',
            result: nextAddr,
          });
        }
      };

      const onChainChanged = (chainHexRaw: unknown) => {
        const chainId =
          typeof chainHexRaw === 'string'
            ? parseInt(chainHexRaw, chainHexRaw.startsWith('0x') ? 16 : 10)
            : Number(chainHexRaw);
        if (!Number.isNaN(chainId)) {
          setConnection((prev) => {
            if (prev.address) {
              fetchBalance(prev.address, chainId, provider);
            }
            return { ...prev, chainId };
          });
          appendLog({
            id: makeLogId(),
            timestamp: new Date().toLocaleTimeString(),
            method: 'event:chainChanged',
            params: [chainHexRaw],
            status: 'approved',
            result: `Chain ID ${chainId}`,
          });
        }
      };

      const onDisconnect = () => {
        activeProviderRef.current = null;
        setConnection((prev) => ({
          ...prev,
          status: 'disconnected',
          address: null,
          chainId: null,
          balanceFormatted: null,
          walletName: null,
          walletIcon: null,
          transport: null,
        }));
        appendLog({
          id: makeLogId(),
          timestamp: new Date().toLocaleTimeString(),
          method: `event:disconnect (${transport})`,
          params: [],
          status: 'approved',
          result: 'Session closed',
        });
      };

      provider.on('accountsChanged', onAccountsChanged);
      provider.on('chainChanged', onChainChanged);
      provider.on('disconnect', onDisconnect);
    },
    [appendLog, fetchBalance]
  );

  // Connect via WalletConnect v2 EthereumProvider (showQrModal: false so OUR custom QR screen renders!)
  const connectWalletConnectQr = useCallback(
    async (deepLinkPrefix?: string) => {
      setConnection((prev) => ({
        ...prev,
        status: 'connecting',
        walletName: 'WalletConnect v2',
        walletIcon: WELL_KNOWN_WALLETS.find((w) => w.id === 'walletconnect')?.icon || null,
        wcUri: null,
        wcQrDataUrl: null,
        errorMessage: null,
        errorCode: null,
      }));

      const logId = makeLogId();
      appendLog({
        id: logId,
        timestamp: new Date().toLocaleTimeString(),
        method: 'walletconnect_v2:init',
        params: { projectId, chains: [1], showQrModal: false },
        status: 'pending',
      });

      try {
        if (wcProviderRef.current) {
          try {
            await wcProviderRef.current.disconnect();
          } catch {
            // ignore cleanup errors
          }
        }

        const wcProvider = await EthereumProvider.init({
          projectId,
          chains: [1],
          optionalChains: [11155111, 137, 42161, 10, 8453, 56, 43114],
          showQrModal: false,
          metadata: {
            name: 'ModalForge Web3 Studio',
            description: 'Custom Web3 Wallet Modal & Client-Side Signing Engine',
            url: typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000',
            icons: [],
          },
        });

        wcProviderRef.current = wcProvider;

        wcProvider.on('display_uri', async (uri: string) => {
          try {
            const dataUrl = await QRCode.toDataURL(uri, {
              width: 320,
              margin: 2,
              color: { dark: '#0B0E14', light: '#FFFFFF' },
            });
            setConnection((prev) => ({
              ...prev,
              status: 'qr-ready',
              wcUri: uri,
              wcQrDataUrl: dataUrl,
            }));
            updateLog(logId, {
              status: 'approved',
              result: `Pairing URI ready (${uri.slice(0, 28)}...)`,
            });
            if (deepLinkPrefix && typeof window !== 'undefined') {
              // Deep link available via QR screen button without calling window.open automatically
            }
          } catch (qrErr) {
            console.error('QR generation failed:', qrErr);
          }
        });

        await wcProvider.connect();

        const accounts = (await wcProvider.request({ method: 'eth_accounts' })) as string[];
        const chainHex = (await wcProvider.request({ method: 'eth_chainId' })) as string;
        const cid = parseInt(chainHex, 16) || 1;
        const addr = accounts[0] as Address;

        if (!addr) {
          throw new Error('WalletConnect session approved without an EVM account.');
        }

        const eipProvider = wcProvider as unknown as EIP1193Provider;
        activeProviderRef.current = eipProvider;
        attachProviderListeners(eipProvider, 'walletconnect-v2');

        setConnection((prev) => ({
          ...prev,
          status: 'connected',
          address: addr,
          chainId: cid,
          transport: 'walletconnect-v2',
          walletName: wcProvider.session?.peer?.metadata?.name || 'WalletConnect v2',
          walletIcon:
            wcProvider.session?.peer?.metadata?.icons?.[0] ||
            WELL_KNOWN_WALLETS.find((w) => w.id === 'walletconnect')?.icon ||
            null,
          wcUri: null,
          wcQrDataUrl: null,
          errorMessage: null,
          errorCode: null,
        }));

        await fetchBalance(addr, cid, eipProvider);
      } catch (err) {
        const { message, code } = normalizeRpcError(err);
        updateLog(logId, { status: 'error', errorMessage: message, errorCode: code ?? undefined });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: message.includes('Project ID')
            ? `${message} — Update your WalletConnect Cloud Project ID in Engine Settings.`
            : message,
          errorCode: code,
        }));
      }
    },
    [appendLog, attachProviderListeners, fetchBalance, projectId, updateLog]
  );

  // Connect an EIP-6963 / Injected wallet or fall back to WalletConnect v2 QR
  const connectWallet = useCallback(
    async (wallet: DiscoveredWallet): Promise<boolean> => {
      if (wallet.kind === 'walletconnect' || !wallet.provider) {
        await connectWalletConnectQr(wallet.deepLinkPrefix);
        return false;
      }

      const provider = wallet.provider;
      const started = performance.now();
      const logId = makeLogId();

      setConnection((prev) => ({
        ...prev,
        status: 'connecting',
        walletName: wallet.name,
        walletIcon: wallet.icon,
        errorMessage: null,
        errorCode: null,
      }));

      appendLog({
        id: logId,
        timestamp: new Date().toLocaleTimeString(),
        method: 'eth_requestAccounts',
        params: [{ wallet: wallet.name, rdns: wallet.rdns }],
        status: 'pending',
      });

      try {
        const accounts = (await provider.request({ method: 'eth_requestAccounts' })) as string[];
        if (!accounts || accounts.length === 0) {
          throw new Error('No accounts returned by wallet.');
        }

        const chainHex = (await provider.request({ method: 'eth_chainId' })) as string;
        const cid = parseInt(chainHex, 16) || 1;
        const addr = accounts[0] as Address;

        activeProviderRef.current = provider;
        attachProviderListeners(provider, 'eip1193');

        updateLog(logId, {
          status: 'approved',
          result: { address: addr, chainId: cid },
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({
          ...prev,
          status: 'connected',
          address: addr,
          chainId: cid,
          walletName: wallet.name,
          walletIcon: wallet.icon,
          transport: 'eip1193',
          errorMessage: null,
          errorCode: null,
        }));

        await fetchBalance(addr, cid, provider);
        return true;
      } catch (err) {
        const { message, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: message,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: message,
          errorCode: code,
        }));
        return false;
      }
    },
    [appendLog, attachProviderListeners, connectWalletConnectQr, fetchBalance, updateLog]
  );

  const disconnect = useCallback(async () => {
    if (wcProviderRef.current) {
      try {
        await wcProviderRef.current.disconnect();
      } catch {
        // ignore
      }
      wcProviderRef.current = null;
    }
    try {
      await wagmiDisconnect();
    } catch {
      // ignore
    }
    activeProviderRef.current = null;
    setConnection({
      status: 'disconnected',
      address: null,
      chainId: null,
      balanceFormatted: null,
      balanceSymbol: 'ETH',
      walletName: null,
      walletIcon: null,
      transport: null,
      wcUri: null,
      wcQrDataUrl: null,
      errorMessage: null,
      errorCode: null,
      lastSignature: null,
      lastSignatureVerified: null,
      lastTxHash: null,
    });
    appendLog({
      id: makeLogId(),
      timestamp: new Date().toLocaleTimeString(),
      method: 'session:disconnect',
      params: [],
      status: 'approved',
      result: 'Wallet disconnected',
    });
  }, [appendLog, wagmiDisconnect]);

  const clearError = useCallback(() => {
    setConnection((prev) => ({
      ...prev,
      status: prev.address ? 'connected' : 'disconnected',
      errorMessage: null,
      errorCode: null,
    }));
  }, []);

  const openReownAppKitFallback = useCallback(() => {
    if (appKitInstance) {
      appKitInstance.open();
    }
  }, []);

  // Helper to get active EIP-1193 provider
  const requireProvider = useCallback((): { provider: EIP1193Provider; address: Address } => {
    const provider = activeProviderRef.current;
    const address = connection.address;
    if (!provider || !address) {
      throw new Error('No wallet connected. Connect an EIP-1193 browser wallet or WalletConnect v2 session first.');
    }
    return { provider, address };
  }, [connection.address]);

  // 1. personal_sign (strictly client-side via connected wallet + Viem verifyMessage)
  const personalSign = useCallback(
    async (message: string): Promise<Hex | null> => {
      const logId = makeLogId();
      const started = performance.now();
      try {
        const { provider, address } = requireProvider();
        const hexMsg = toHex(message);
        appendLog({
          id: logId,
          timestamp: new Date().toLocaleTimeString(),
          method: 'personal_sign',
          params: [hexMsg, address],
          status: 'pending',
        });

        const signature = (await provider.request({
          method: 'personal_sign',
          params: [hexMsg, address],
        })) as Hex;

        const verified = await verifyMessage({
          address,
          message,
          signature,
        });

        updateLog(logId, {
          status: 'approved',
          result: signature,
          verified,
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({
          ...prev,
          lastSignature: signature,
          lastSignatureVerified: verified,
          errorMessage: null,
          errorCode: null,
        }));

        return signature;
      } catch (err) {
        const { message: errMsg, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: errMsg,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
          errorCode: code,
        }));
        return null;
      }
    },
    [appendLog, requireProvider, updateLog]
  );

  // 2. eth_signTypedData_v4 (EIP-712 client-side via connected wallet + Viem verifyTypedData)
  const signTypedDataV4 = useCallback(
    async (payload: TypedDataPayload): Promise<Hex | null> => {
      const logId = makeLogId();
      const started = performance.now();
      try {
        const { provider, address } = requireProvider();

        const fullTypedData = {
          types: {
            EIP712Domain: [
              { name: 'name', type: 'string' },
              { name: 'version', type: 'string' },
              { name: 'chainId', type: 'uint256' },
              { name: 'verifyingContract', type: 'address' },
            ],
            ...payload.types,
          },
          primaryType: payload.primaryType,
          domain: payload.domain,
          message: payload.message,
        };

        appendLog({
          id: logId,
          timestamp: new Date().toLocaleTimeString(),
          method: 'eth_signTypedData_v4',
          params: [address, fullTypedData],
          status: 'pending',
        });

        const signature = (await provider.request({
          method: 'eth_signTypedData_v4',
          params: [address, JSON.stringify(fullTypedData)],
        })) as Hex;

        let verified = false;
        try {
          verified = await verifyTypedData({
            address,
            domain: payload.domain,
            types: payload.types,
            primaryType: payload.primaryType,
            message: payload.message,
            signature,
          });
        } catch {
          verified = false;
        }

        updateLog(logId, {
          status: 'approved',
          result: signature,
          verified,
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({
          ...prev,
          lastSignature: signature,
          lastSignatureVerified: verified,
          errorMessage: null,
          errorCode: null,
        }));

        return signature;
      } catch (err) {
        const { message: errMsg, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: errMsg,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
          errorCode: code,
        }));
        return null;
      }
    },
    [appendLog, requireProvider, updateLog]
  );

  // 3. eth_sendTransaction (client-side via connected wallet)
  const sendTransaction = useCallback(
    async (draft: TxDraft): Promise<Hex | null> => {
      const logId = makeLogId();
      const started = performance.now();
      try {
        const { provider, address } = requireProvider();
        if (!isAddress(draft.to)) {
          throw new Error('Recipient address must be a valid 20-byte hex EVM address.');
        }

        const valueWei = parseEther(draft.valueEth || '0');
        const txParams: Record<string, string> = {
          from: address,
          to: draft.to,
          value: toHex(valueWei),
          data: draft.dataHex && draft.dataHex.startsWith('0x') ? draft.dataHex : '0x',
        };
        if (draft.gasLimit && Number(draft.gasLimit) > 0) {
          txParams.gas = toHex(BigInt(draft.gasLimit));
        }

        appendLog({
          id: logId,
          timestamp: new Date().toLocaleTimeString(),
          method: 'eth_sendTransaction',
          params: [txParams],
          status: 'pending',
        });

        const txHash = (await provider.request({
          method: 'eth_sendTransaction',
          params: [txParams],
        })) as Hex;

        updateLog(logId, {
          status: 'approved',
          result: txHash,
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({
          ...prev,
          lastTxHash: txHash,
          errorMessage: null,
          errorCode: null,
        }));

        return txHash;
      } catch (err) {
        const { message: errMsg, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: errMsg,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
          errorCode: code,
        }));
        return null;
      }
    },
    [appendLog, requireProvider, updateLog]
  );

  // 4 & 5. wallet_switchEthereumChain + automatic 4902 fallback to wallet_addEthereumChain
  const addChain = useCallback(
    async (draft: AddChainDraft): Promise<boolean> => {
      const logId = makeLogId();
      const started = performance.now();
      try {
        const { provider } = requireProvider();
        const chainHex = toHex(draft.chainId);
        const paramObj = {
          chainId: chainHex,
          chainName: draft.chainName,
          nativeCurrency: {
            name: draft.symbol,
            symbol: draft.symbol,
            decimals: draft.decimals,
          },
          rpcUrls: [draft.rpcUrl],
          blockExplorerUrls: draft.explorerUrl ? [draft.explorerUrl] : undefined,
        };

        appendLog({
          id: logId,
          timestamp: new Date().toLocaleTimeString(),
          method: 'wallet_addEthereumChain',
          params: [paramObj],
          status: 'pending',
        });

        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [paramObj],
        });

        updateLog(logId, {
          status: 'approved',
          result: `Added ${draft.chainName} (${chainHex})`,
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({ ...prev, chainId: draft.chainId }));
        return true;
      } catch (err) {
        const { message: errMsg, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: errMsg,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
          errorCode: code,
        }));
        return false;
      }
    },
    [appendLog, requireProvider, updateLog]
  );

  const switchChain = useCallback(
    async (chainId: number): Promise<boolean> => {
      const logId = makeLogId();
      const started = performance.now();
      try {
        const { provider, address } = requireProvider();
        const hexChainId = toHex(chainId);

        appendLog({
          id: logId,
          timestamp: new Date().toLocaleTimeString(),
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: hexChainId }],
          status: 'pending',
        });

        try {
          await provider.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: hexChainId }],
          });
        } catch (switchErr) {
          const { code } = normalizeRpcError(switchErr);
          const known = EVM_CHAINS.find((c) => c.id === chainId);
          if (code === 4902 && known) {
            await provider.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: known.hexId,
                  chainName: known.name,
                  nativeCurrency: known.nativeCurrency,
                  rpcUrls: known.rpcUrls,
                  blockExplorerUrls: known.blockExplorerUrls,
                },
              ],
            });
          } else {
            throw switchErr;
          }
        }

        updateLog(logId, {
          status: 'approved',
          result: `Switched to chain ${chainId}`,
          durationMs: Math.round(performance.now() - started),
        });

        setConnection((prev) => ({ ...prev, chainId }));
        await fetchBalance(address, chainId, provider);
        return true;
      } catch (err) {
        const { message: errMsg, code } = normalizeRpcError(err);
        updateLog(logId, {
          status: code === 4001 ? 'rejected' : 'error',
          errorMessage: errMsg,
          errorCode: code ?? undefined,
          durationMs: Math.round(performance.now() - started),
        });
        setConnection((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
          errorCode: code,
        }));
        return false;
      }
    },
    [appendLog, fetchBalance, requireProvider, updateLog]
  );

  const value: Web3EngineContextValue = {
    projectId,
    setProjectId,
    wallets,
    connection,
    rpcLogs,
    clearRpcLogs,
    refreshWallets,
    connectWallet,
    connectWalletConnectQr,
    disconnect,
    clearError,
    openReownAppKitFallback,
    personalSign,
    signTypedDataV4,
    sendTransaction,
    switchChain,
    addChain,
    refreshBalance,
    signMessageDraft,
    setSignMessageDraft,
    typedDataDraft,
    setTypedDataDraft,
    txDraft,
    setTxDraft,
    activeRpcMethod,
    setActiveRpcMethod,
    appKitReady: Boolean(appKitInstance),
  };

  return <Web3EngineContext.Provider value={value}>{children}</Web3EngineContext.Provider>;
}

export function Web3EngineProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Web3EngineInner>{children}</Web3EngineInner>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function useWeb3Engine(): Web3EngineContextValue {
  const ctx = useContext(Web3EngineContext);
  if (!ctx) {
    throw new Error('useWeb3Engine must be used inside Web3EngineProvider');
  }
  return ctx;
}
