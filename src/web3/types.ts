import type { Address, Hex } from 'viem';

export interface EIP1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

export interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

export interface DiscoveredWallet {
  id: string;
  name: string;
  icon: string;
  rdns: string;
  kind: 'eip6963' | 'injected' | 'walletconnect' | 'wagmi';
  installed: boolean;
  provider?: EIP1193Provider;
  deepLinkPrefix?: string;
}

export interface EvmChainMeta {
  id: number;
  hexId: string;
  name: string;
  shortName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
  badgeColor: string;
}

export interface RpcLogEntry {
  id: string;
  timestamp: string;
  method: string;
  params: unknown;
  status: 'pending' | 'approved' | 'rejected' | 'error';
  result?: unknown;
  errorMessage?: string;
  errorCode?: number;
  durationMs?: number;
  verified?: boolean;
}

export interface TypedDataPayload {
  domain: {
    name: string;
    version: string;
    chainId: number;
    verifyingContract: Address;
  };
  types: Record<string, Array<{ name: string; type: string }>>;
  primaryType: string;
  message: Record<string, unknown>;
}

export interface TxDraft {
  to: string;
  valueEth: string;
  dataHex: string;
  gasLimit?: string;
}

export interface AddChainDraft {
  chainId: number;
  chainName: string;
  rpcUrl: string;
  symbol: string;
  decimals: number;
  explorerUrl: string;
}

export type ConnectionTransport = 'eip1193' | 'walletconnect-v2' | 'wagmi-appkit' | null;

export interface WalletConnectionState {
  status: 'disconnected' | 'connecting' | 'qr-ready' | 'connected' | 'error';
  address: Address | null;
  chainId: number | null;
  balanceFormatted: string | null;
  balanceSymbol: string;
  walletName: string | null;
  walletIcon: string | null;
  transport: ConnectionTransport;
  wcUri: string | null;
  wcQrDataUrl: string | null;
  errorMessage: string | null;
  errorCode: number | null;
  lastSignature: Hex | null;
  lastSignatureVerified: boolean | null;
  lastTxHash: Hex | null;
}
