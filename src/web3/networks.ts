import {
  mainnet,
  sepolia,
  polygon,
  arbitrum,
  optimism,
  base,
  bsc,
  avalanche,
} from '@reown/appkit/networks';
import type { AppKitNetwork } from '@reown/appkit/networks';
import type { EvmChainMeta } from './types';

export const APPKIT_NETWORKS: [AppKitNetwork, ...AppKitNetwork[]] = [
  mainnet,
  sepolia,
  polygon,
  arbitrum,
  optimism,
  base,
  bsc,
  avalanche,
];

export const EVM_CHAINS: EvmChainMeta[] = [
  {
    id: 1,
    hexId: '0x1',
    name: 'Ethereum Mainnet',
    shortName: 'Ethereum',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://cloudflare-eth.com'],
    blockExplorerUrls: ['https://etherscan.io'],
    badgeColor: '#627EEA',
  },
  {
    id: 11155111,
    hexId: '0xaa36a7',
    name: 'Sepolia Testnet',
    shortName: 'Sepolia',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://rpc.sepolia.org'],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
    badgeColor: '#94A3B8',
  },
  {
    id: 137,
    hexId: '0x89',
    name: 'Polygon PoS',
    shortName: 'Polygon',
    nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
    rpcUrls: ['https://polygon-rpc.com'],
    blockExplorerUrls: ['https://polygonscan.com'],
    badgeColor: '#8247E5',
  },
  {
    id: 42161,
    hexId: '0xa4b1',
    name: 'Arbitrum One',
    shortName: 'Arbitrum',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://arb1.arbitrum.io/rpc'],
    blockExplorerUrls: ['https://arbiscan.io'],
    badgeColor: '#28A0F0',
  },
  {
    id: 10,
    hexId: '0xa',
    name: 'OP Mainnet',
    shortName: 'Optimism',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://mainnet.optimism.io'],
    blockExplorerUrls: ['https://optimistic.etherscan.io'],
    badgeColor: '#FF0420',
  },
  {
    id: 8453,
    hexId: '0x2105',
    name: 'Base',
    shortName: 'Base',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://mainnet.base.org'],
    blockExplorerUrls: ['https://basescan.org'],
    badgeColor: '#0052FF',
  },
  {
    id: 56,
    hexId: '0x38',
    name: 'BNB Smart Chain',
    shortName: 'BNB Chain',
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
    rpcUrls: ['https://bsc-dataseed.binance.org'],
    blockExplorerUrls: ['https://bscscan.com'],
    badgeColor: '#F3BA2F',
  },
  {
    id: 43114,
    hexId: '0xa86a',
    name: 'Avalanche C-Chain',
    shortName: 'Avalanche',
    nativeCurrency: { name: 'AVAX', symbol: 'AVAX', decimals: 18 },
    rpcUrls: ['https://api.avax.network/ext/bc/C/rpc'],
    blockExplorerUrls: ['https://snowtrace.io'],
    badgeColor: '#E84142',
  },
];

// Clean inline SVG data URIs for popular wallets when not yet installed in browser
function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const WELL_KNOWN_WALLETS = [
  {
    id: 'metamask',
    name: 'MetaMask',
    rdns: 'io.metamask',
    deepLinkPrefix: 'https://metamask.app.link/wc?uri=',
    icon: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#FFF3E8"/><path d="M25.8 6.5L17.4 12.7l1.5-3.7 6.9-2.5z" fill="#E17726"/><path d="M6.2 6.5l8.3 6.3-1.4-3.8-6.9-2.5zM22.7 20.8l-2.2 3.4 4.8 1.3 1.4-4.6-4-.1zM5.3 20.9l1.3 4.6 4.8-1.3-2.2-3.4-3.9.1z" fill="#E27625"/><path d="M11.2 14.5l-1.3 2 4.7.2-.2-5.1-3.2 2.9zM20.8 14.5l-3.3-3-.1 5.2 4.7-.2-1.3-2zM11.4 24.2l2.9-1.4-2.5-1.9-.4 3.3zM17.7 22.8l2.9 1.4-.4-3.3-2.5 1.9z" fill="#E27625"/><path d="M20.6 24.2l-2.9-1.4.2 1.9v.8l2.7-1.3zM11.4 24.2l2.7 1.3v-.8l.2-1.9-2.9 1.4z" fill="#D5BFB2"/><path d="M14.2 19l-2.4-.7 1.7-.8.7 1.5zM17.8 19l.7-1.5 1.7.8-2.4.7z" fill="#233447"/></svg>'
    ),
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    rdns: 'com.coinbase.wallet',
    deepLinkPrefix: 'https://go.cb-w.com/wc?uri=',
    icon: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0052FF"/><circle cx="16" cy="16" r="9.5" fill="#FFFFFF"/><rect x="13" y="13" width="6" height="6" rx="1.5" fill="#0052FF"/></svg>'
    ),
  },
  {
    id: 'rabby',
    name: 'Rabby Wallet',
    rdns: 'io.rabby',
    deepLinkPrefix: '',
    icon: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#7084FF"/><path d="M22.5 19.2c-1.8 2.4-5.7 3.3-9.3 2.3-3.1-.9-4.7-3.4-3.9-5.8.7-2.2 3.1-3.3 5.8-2.7 2.2.5 4.2 2.2 5.4 4.1.7-.9 1.4-2.4 1.1-3.8-.3-1.4-1.4-2.3-2.6-2.2 1.6-1.4 4.1-.9 4.9 1.1.7 1.8-.2 4.7-1.4 7z" fill="#FFFFFF"/></svg>'
    ),
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    rdns: 'me.rainbow',
    deepLinkPrefix: 'https://rnbwapp.com/wc?uri=',
    icon: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#174299"/><path d="M8 21a8 8 0 0 1 8-8h0a8 8 0 0 1 8 8" fill="none" stroke="#FF4D4D" stroke-width="3" stroke-linecap="round"/><path d="M11 21a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5" fill="none" stroke="#FFD23F" stroke-width="3" stroke-linecap="round"/><path d="M14 21a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2" fill="none" stroke="#3B82F6" stroke-width="3" stroke-linecap="round"/></svg>'
    ),
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    rdns: 'com.walletconnect',
    deepLinkPrefix: '',
    icon: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#3B99FC"/><path d="M10.4 12.6c3.1-3 8.1-3 11.2 0l.4.4c.1.1.1.4 0 .5l-1.3 1.2c-.1.1-.2.1-.3 0l-.5-.5c-2.2-2.1-5.7-2.1-7.8 0l-.5.5c-.1.1-.2.1-.3 0L10 13.5c-.1-.1-.1-.4 0-.5l.4-.4zm13.8 2.6l1.1 1.1c.1.1.1.4 0 .5l-5.1 4.9c-.1.1-.4.1-.5 0l-3.6-3.5c0-.1-.1-.1-.2 0l-3.6 3.5c-.1.1-.4.1-.5 0l-5.1-4.9c-.1-.1-.1-.4 0-.5l1.1-1.1c.1-.1.4-.1.5 0l3.6 3.5c0 .1.1.1.2 0l3.6-3.5c.1-.1.4-.1.5 0l3.6 3.5c0 .1.1.1.2 0l3.6-3.5c.1-.1.4-.1.5 0z" fill="#FFFFFF"/></svg>'
    ),
  },
];

export function getChainMeta(chainId: number | null): EvmChainMeta | undefined {
  if (!chainId) return undefined;
  return EVM_CHAINS.find((c) => c.id === chainId);
}
