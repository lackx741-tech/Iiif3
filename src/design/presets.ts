import type { ModalDesignConfig, ModalElementNode, ModalScreenId } from './types';

const noBorder = { width: 0, style: 'none' as const, color: 'transparent' };
const noShadow = { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)', inset: false };
const zeroEdges = { top: 0, right: 0, bottom: 0, left: 0 };
const zeroRadii = { tl: 0, tr: 0, br: 0, bl: 0 };
const uniformRadii = (r: number) => ({ tl: r, tr: r, br: r, bl: r });
const solidBg = (c: string) => ({
  mode: 'solid' as const,
  solidColor: c,
  gradientAngle: 135,
  gradientFrom: c,
  gradientTo: c,
});

interface PaletteSpec {
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  danger: string;
  fontDisplay: string;
  fontBody: string;
  radiusContainer: number;
  radiusCard: number;
  radiusButton: number;
}

function buildElementsForPalette(p: PaletteSpec): ModalElementNode[] {
  const typo = (size: number, weight: number, color = p.textPrimary, align: 'left' | 'center' | 'right' = 'left') => ({
    fontFamily: weight >= 600 ? p.fontDisplay : p.fontBody,
    fontSize: size,
    fontWeight: weight,
    letterSpacing: weight >= 600 ? -0.2 : 0,
    lineHeight: 1.4,
    color,
    textAlign: align,
  });

  const makeEl = (
    id: string,
    screen: ModalScreenId,
    kind: ModalElementNode['kind'],
    label: string,
    order: number,
    overrides: Partial<ModalElementNode> = {}
  ): ModalElementNode => ({
    id,
    screen,
    kind,
    label,
    visible: true,
    order,
    positionMode: 'flow',
    x: 0,
    y: 0,
    width: '100%',
    height: 'auto',
    zIndex: 1,
    padding: { ...zeroEdges },
    margin: { ...zeroEdges },
    background: solidBg('transparent'),
    border: { ...noBorder },
    radius: { ...zeroRadii },
    shadow: { ...noShadow },
    opacity: 1,
    typography: typo(14, 400),
    ...overrides,
  });

  return [
    // 1. WALLET SELECT SCREEN
    makeEl('ws-title', 'walletSelect', 'title', 'Modal Title', 1, {
      textContent: 'Connect Wallet',
      typography: typo(18, 700, p.textPrimary, 'left'),
      margin: { top: 0, right: 0, bottom: 4, left: 0 },
    }),
    makeEl('ws-subtitle', 'walletSelect', 'subtitle', 'Subtitle', 2, {
      textContent: 'Choose an EVM wallet or scan via WalletConnect v2',
      typography: typo(13, 400, p.textMuted, 'left'),
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
    }),
    makeEl('ws-close', 'walletSelect', 'closeButton', 'Close Button', 3, {
      positionMode: 'absolute',
      x: 344,
      y: 20,
      width: '32px',
      height: '32px',
      zIndex: 10,
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(14, 600, p.textMuted, 'center'),
      iconSize: 16,
    }),
    makeEl('ws-search', 'walletSelect', 'searchInput', 'Wallet Search Input', 4, {
      placeholder: 'Search wallets...',
      padding: { top: 10, right: 12, bottom: 10, left: 36 },
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusButton),
      typography: typo(13, 400, p.textPrimary, 'left'),
      iconSize: 15,
    }),
    makeEl('ws-list', 'walletSelect', 'walletList', 'Wallet Cards Container', 5, {
      gap: 8,
      columns: 1,
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
    }),
    makeEl('ws-card', 'walletSelect', 'walletCard', 'Wallet Card Style', 6, {
      padding: { top: 11, right: 14, bottom: 11, left: 14 },
      background: solidBg(p.surfaceElevated),
      hoverBgColor: p.surfaceHover,
      border: { width: 1, style: 'solid', color: p.border },
      hoverBorderColor: p.accent,
      radius: uniformRadii(p.radiusCard),
      typography: typo(14, 600, p.textPrimary, 'left'),
    }),
    makeEl('ws-logo', 'walletSelect', 'walletLogo', 'Wallet Logo Box', 7, {
      width: '36px',
      height: '36px',
      iconSize: 28,
      imageFit: 'contain',
      imagePosition: 'center',
      padding: { top: 4, right: 4, bottom: 4, left: 4 },
      background: solidBg(p.surface),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(9),
    }),
    makeEl('ws-connect-btn', 'walletSelect', 'connectButton', 'WalletConnect QR Button', 8, {
      textContent: 'Scan WalletConnect v2 QR',
      padding: { top: 12, right: 16, bottom: 12, left: 16 },
      margin: { top: 4, right: 0, bottom: 10, left: 0 },
      background: solidBg(p.accent),
      border: { ...noBorder },
      radius: uniformRadii(p.radiusButton),
      typography: typo(14, 600, p.accentText, 'center'),
    }),
    makeEl('ws-footer', 'walletSelect', 'footerNote', 'Footer Helper Text', 9, {
      textContent: 'Client-side EIP-1193 signing. Keys remain in your wallet.',
      typography: typo(11.5, 400, p.textMuted, 'center'),
      padding: { top: 4, right: 0, bottom: 0, left: 0 },
    }),

    // 2. QR CODE SCREEN
    makeEl('qr-back', 'qrCode', 'backButton', 'Back Button', 1, {
      textContent: 'Back',
      width: 'auto',
      padding: { top: 6, right: 10, bottom: 6, left: 10 },
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(12.5, 500, p.textPrimary, 'left'),
    }),
    makeEl('qr-title', 'qrCode', 'title', 'QR Screen Title', 2, {
      textContent: 'Scan with Mobile Wallet',
      typography: typo(17, 700, p.textPrimary, 'center'),
      margin: { top: 0, right: 0, bottom: 4, left: 0 },
    }),
    makeEl('qr-subtitle', 'qrCode', 'subtitle', 'QR Instructions', 3, {
      textContent: 'Open MetaMask, Rainbow, Trust, or any WalletConnect v2 compatible mobile wallet.',
      typography: typo(12.5, 400, p.textMuted, 'center'),
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
    }),
    makeEl('qr-frame', 'qrCode', 'qrFrame', 'QR Code Frame', 4, {
      width: '248px',
      height: '248px',
      padding: { top: 14, right: 14, bottom: 14, left: 14 },
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
      background: solidBg('#FFFFFF'),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(16),
      shadow: { x: 0, y: 8, blur: 24, spread: -4, color: 'rgba(0,0,0,0.28)', inset: false },
    }),
    makeEl('qr-copy', 'qrCode', 'qrCopyButton', 'Copy Pairing URI Button', 5, {
      textContent: 'Copy WalletConnect URI',
      padding: { top: 10, right: 16, bottom: 10, left: 16 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusButton),
      typography: typo(13, 600, p.textPrimary, 'center'),
    }),

    // 3. CONNECTING SCREEN
    makeEl('conn-back', 'connecting', 'backButton', 'Cancel Button', 1, {
      textContent: 'Cancel',
      width: 'auto',
      padding: { top: 6, right: 10, bottom: 6, left: 10 },
      margin: { top: 0, right: 0, bottom: 16, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(12.5, 500, p.textPrimary, 'left'),
    }),
    makeEl('conn-spinner', 'connecting', 'spinner', 'Loading Spinner', 2, {
      margin: { top: 16, right: 0, bottom: 20, left: 0 },
    }),
    makeEl('conn-title', 'connecting', 'title', 'Connecting Heading', 3, {
      textContent: 'Awaiting Wallet Approval',
      typography: typo(17, 700, p.textPrimary, 'center'),
      margin: { top: 0, right: 0, bottom: 6, left: 0 },
    }),
    makeEl('conn-sub', 'connecting', 'subtitle', 'Connecting Description', 4, {
      textContent: 'Confirm the connection request inside your wallet extension or mobile app.',
      typography: typo(13, 400, p.textMuted, 'center'),
      margin: { top: 0, right: 0, bottom: 16, left: 0 },
    }),

    // 4. NETWORKS SCREEN
    makeEl('net-back', 'networks', 'backButton', 'Back Button', 1, {
      textContent: 'Back',
      width: 'auto',
      padding: { top: 6, right: 10, bottom: 6, left: 10 },
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(12.5, 500, p.textPrimary, 'left'),
    }),
    makeEl('net-title', 'networks', 'title', 'Networks Title', 2, {
      textContent: 'Select Network',
      typography: typo(18, 700, p.textPrimary, 'left'),
      margin: { top: 0, right: 0, bottom: 4, left: 0 },
    }),
    makeEl('net-sub', 'networks', 'subtitle', 'Networks Subtitle', 3, {
      textContent: 'Switch or add an EVM chain via wallet_switchEthereumChain',
      typography: typo(12.5, 400, p.textMuted, 'left'),
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
    }),
    makeEl('net-grid', 'networks', 'networkGrid', 'Network Cards Grid', 4, {
      columns: 2,
      gap: 8,
      padding: { top: 10, right: 12, bottom: 10, left: 12 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusCard),
      typography: typo(13, 600, p.textPrimary, 'left'),
    }),

    // 5. ACCOUNT SCREEN
    makeEl('acc-title', 'account', 'title', 'Account Heading', 1, {
      textContent: 'Connected Wallet',
      typography: typo(17, 700, p.textPrimary, 'left'),
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
    }),
    makeEl('acc-summary', 'account', 'accountSummary', 'Address & Balance Card', 2, {
      padding: { top: 16, right: 16, bottom: 16, left: 16 },
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusCard),
      typography: typo(15, 600, p.textPrimary, 'left'),
    }),
    makeEl('acc-actions', 'account', 'actionRow', 'Account Actions', 3, {
      gap: 8,
      padding: { top: 10, right: 14, bottom: 10, left: 14 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusButton),
      typography: typo(13, 600, p.textPrimary, 'center'),
    }),

    // 6. SIGNING REQUEST SCREEN
    makeEl('sig-back', 'signRequest', 'backButton', 'Back Button', 1, {
      textContent: 'Back',
      width: 'auto',
      padding: { top: 6, right: 10, bottom: 6, left: 10 },
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(12.5, 500, p.textPrimary, 'left'),
    }),
    makeEl('sig-title', 'signRequest', 'title', 'Signing Heading', 2, {
      textContent: 'Signature Request',
      typography: typo(18, 700, p.textPrimary, 'left'),
      margin: { top: 0, right: 0, bottom: 4, left: 0 },
    }),
    makeEl('sig-sub', 'signRequest', 'subtitle', 'Signing Subtitle', 3, {
      textContent: 'Review payload and approve inside your connected wallet',
      typography: typo(12.5, 400, p.textMuted, 'left'),
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
    }),
    makeEl('sig-payload', 'signRequest', 'signPayload', 'Message / EIP-712 Box', 4, {
      padding: { top: 12, right: 12, bottom: 12, left: 12 },
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusCard),
      typography: typo(12, 500, p.textPrimary, 'left'),
    }),
    makeEl('sig-btn', 'signRequest', 'connectButton', 'Request Wallet Signature', 5, {
      textContent: 'Sign in Wallet',
      padding: { top: 12, right: 16, bottom: 12, left: 16 },
      background: solidBg(p.accent),
      border: { ...noBorder },
      radius: uniformRadii(p.radiusButton),
      typography: typo(14, 600, p.accentText, 'center'),
    }),

    // 7. TRANSACTION SCREEN
    makeEl('tx-back', 'transaction', 'backButton', 'Back Button', 1, {
      textContent: 'Back',
      width: 'auto',
      padding: { top: 6, right: 10, bottom: 6, left: 10 },
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(8),
      typography: typo(12.5, 500, p.textPrimary, 'left'),
    }),
    makeEl('tx-title', 'transaction', 'title', 'Transaction Heading', 2, {
      textContent: 'Send Transaction',
      typography: typo(18, 700, p.textPrimary, 'left'),
      margin: { top: 0, right: 0, bottom: 4, left: 0 },
    }),
    makeEl('tx-sub', 'transaction', 'subtitle', 'Transaction Subtitle', 3, {
      textContent: 'Dispatch eth_sendTransaction to your connected wallet for confirmation',
      typography: typo(12.5, 400, p.textMuted, 'left'),
      margin: { top: 0, right: 0, bottom: 12, left: 0 },
    }),
    makeEl('tx-summary', 'transaction', 'txSummary', 'Transaction Details Card', 4, {
      padding: { top: 12, right: 14, bottom: 12, left: 14 },
      margin: { top: 0, right: 0, bottom: 14, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.border },
      radius: uniformRadii(p.radiusCard),
      typography: typo(13, 500, p.textPrimary, 'left'),
    }),
    makeEl('tx-btn', 'transaction', 'connectButton', 'Send Transaction CTA', 5, {
      textContent: 'Confirm in Wallet',
      padding: { top: 12, right: 16, bottom: 12, left: 16 },
      background: solidBg(p.accent),
      border: { ...noBorder },
      radius: uniformRadii(p.radiusButton),
      typography: typo(14, 600, p.accentText, 'center'),
    }),

    // 8. ERROR SCREEN
    makeEl('err-box', 'error', 'errorBox', 'Error Alert Box', 1, {
      padding: { top: 18, right: 16, bottom: 18, left: 16 },
      margin: { top: 8, right: 0, bottom: 14, left: 0 },
      background: solidBg(p.surfaceElevated),
      border: { width: 1, style: 'solid', color: p.danger },
      radius: uniformRadii(p.radiusCard),
      typography: typo(13.5, 500, p.textPrimary, 'center'),
    }),
    makeEl('err-retry', 'error', 'connectButton', 'Retry / Back CTA', 2, {
      textContent: 'Return to Wallets',
      padding: { top: 11, right: 16, bottom: 11, left: 16 },
      background: solidBg(p.accent),
      border: { ...noBorder },
      radius: uniformRadii(p.radiusButton),
      typography: typo(13.5, 600, p.accentText, 'center'),
    }),
  ];
}

export const DESIGN_PRESETS: ModalDesignConfig[] = [
  {
    id: 'obsidian-precision',
    name: 'Obsidian Precision',
    description: 'High-contrast dark architectural modal with crisp 1px borders and electric blue action trigger.',
    updatedAt: new Date().toISOString(),
    container: {
      width: 400,
      height: 'auto',
      maxHeight: 620,
      padding: { top: 24, right: 24, bottom: 20, left: 24 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      background: {
        mode: 'linear-gradient',
        solidColor: '#11151E',
        gradientAngle: 165,
        gradientFrom: '#161B26',
        gradientTo: '#0D1017',
      },
      border: { width: 1, style: 'solid', color: '#242B3A' },
      radius: uniformRadii(20),
      shadow: { x: 0, y: 24, blur: 64, spread: -12, color: 'rgba(0, 0, 0, 0.72)', inset: false },
      opacity: 1,
      zIndex: 9999,
      backdropColor: '#04060A',
      backdropOpacity: 0.76,
      backdropBlur: 10,
      backdropZIndex: 9998,
      animation: {
        preset: 'scale',
        durationMs: 180,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
    breakpoints: {
      tabletMaxWidth: 900,
      mobileMaxWidth: 520,
      tablet: { containerWidth: 390, fontScale: 0.98, walletColumns: 1, networkColumns: 2, qrSize: 220 },
      mobile: {
        containerWidth: 346,
        containerPadding: { top: 18, right: 16, bottom: 16, left: 16 },
        fontScale: 0.94,
        walletColumns: 1,
        networkColumns: 2,
        qrSize: 200,
      },
    },
    loadingAnimation: {
      style: 'ring',
      size: 48,
      thickness: 3,
      color: '#3B82F6',
      trackColor: '#1E2636',
      speedMs: 850,
    },
    qrStyle: {
      size: 220,
      fgColor: '#0B0E14',
      bgColor: '#FFFFFF',
      quietZone: 2,
    },
    elements: buildElementsForPalette({
      surface: '#0D1017',
      surfaceElevated: '#181E2B',
      surfaceHover: '#202839',
      border: '#273042',
      textPrimary: '#F3F6FC',
      textMuted: '#8E9BB0',
      accent: '#2563EB',
      accentText: '#FFFFFF',
      danger: '#DC2626',
      fontDisplay: "'Plus Jakarta Sans', sans-serif",
      fontBody: "'DM Sans', sans-serif",
      radiusContainer: 20,
      radiusCard: 12,
      radiusButton: 10,
    }),
  },
  {
    id: 'swiss-paper',
    name: 'Swiss Paper Light',
    description: 'Editorial light canvas with sharp 1px hairlines, tabular precision, and deep ink actions.',
    updatedAt: new Date().toISOString(),
    container: {
      width: 410,
      height: 'auto',
      maxHeight: 620,
      padding: { top: 24, right: 24, bottom: 20, left: 24 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      background: solidBg('#FFFFFF'),
      border: { width: 1, style: 'solid', color: '#E2E8F0' },
      radius: uniformRadii(16),
      shadow: { x: 0, y: 20, blur: 48, spread: -12, color: 'rgba(15, 23, 42, 0.18)', inset: false },
      opacity: 1,
      zIndex: 9999,
      backdropColor: '#0F172A',
      backdropOpacity: 0.45,
      backdropBlur: 6,
      backdropZIndex: 9998,
      animation: {
        preset: 'slide-up',
        durationMs: 200,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
    breakpoints: {
      tabletMaxWidth: 900,
      mobileMaxWidth: 520,
      tablet: { containerWidth: 390, fontScale: 0.98, walletColumns: 1, networkColumns: 2, qrSize: 220 },
      mobile: {
        containerWidth: 346,
        containerPadding: { top: 18, right: 16, bottom: 16, left: 16 },
        fontScale: 0.94,
        walletColumns: 1,
        networkColumns: 2,
        qrSize: 200,
      },
    },
    loadingAnimation: {
      style: 'dual-ring',
      size: 46,
      thickness: 3,
      color: '#0F172A',
      trackColor: '#E2E8F0',
      speedMs: 900,
    },
    qrStyle: {
      size: 220,
      fgColor: '#0F172A',
      bgColor: '#FFFFFF',
      quietZone: 2,
    },
    elements: buildElementsForPalette({
      surface: '#FFFFFF',
      surfaceElevated: '#F8FAFC',
      surfaceHover: '#F1F5F9',
      border: '#E2E8F0',
      textPrimary: '#0F172A',
      textMuted: '#64748B',
      accent: '#0F172A',
      accentText: '#FFFFFF',
      danger: '#DC2626',
      fontDisplay: "'Plus Jakarta Sans', sans-serif",
      fontBody: "'DM Sans', sans-serif",
      radiusContainer: 16,
      radiusCard: 10,
      radiusButton: 10,
    }),
  },
  {
    id: 'grid-tile-compact',
    name: 'Compact Tile Grid',
    description: '2-column wallet grid layout with tight corners and brushed slate surface.',
    updatedAt: new Date().toISOString(),
    container: {
      width: 440,
      height: 'auto',
      maxHeight: 620,
      padding: { top: 22, right: 22, bottom: 20, left: 22 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      background: {
        mode: 'radial-gradient',
        solidColor: '#141923',
        gradientAngle: 180,
        gradientFrom: '#1C2331',
        gradientTo: '#0F131B',
      },
      border: { width: 1, style: 'solid', color: '#2D374B' },
      radius: uniformRadii(14),
      shadow: { x: 0, y: 28, blur: 60, spread: -10, color: 'rgba(0, 0, 0, 0.65)', inset: false },
      opacity: 1,
      zIndex: 9999,
      backdropColor: '#05070B',
      backdropOpacity: 0.8,
      backdropBlur: 12,
      backdropZIndex: 9998,
      animation: {
        preset: 'fade',
        durationMs: 160,
        easing: 'ease-out',
      },
    },
    breakpoints: {
      tabletMaxWidth: 900,
      mobileMaxWidth: 520,
      tablet: { containerWidth: 410, fontScale: 0.98, walletColumns: 2, networkColumns: 2, qrSize: 220 },
      mobile: {
        containerWidth: 350,
        containerPadding: { top: 18, right: 16, bottom: 16, left: 16 },
        fontScale: 0.94,
        walletColumns: 2,
        networkColumns: 2,
        qrSize: 196,
      },
    },
    loadingAnimation: {
      style: 'pulse-square',
      size: 44,
      thickness: 3,
      color: '#10B981',
      trackColor: '#1E293B',
      speedMs: 1000,
    },
    qrStyle: {
      size: 220,
      fgColor: '#0F172A',
      bgColor: '#FFFFFF',
      quietZone: 2,
    },
    elements: buildElementsForPalette({
      surface: '#111620',
      surfaceElevated: '#1A2130',
      surfaceHover: '#232D40',
      border: '#2D374B',
      textPrimary: '#F8FAFC',
      textMuted: '#94A3B8',
      accent: '#059669',
      accentText: '#FFFFFF',
      danger: '#EF4444',
      fontDisplay: "'Plus Jakarta Sans', sans-serif",
      fontBody: "'DM Sans', sans-serif",
      radiusContainer: 14,
      radiusCard: 10,
      radiusButton: 8,
    }).map((el) => (el.id === 'ws-list' ? { ...el, columns: 2, gap: 10 } : el)),
  },
];

export function cloneDesignConfig(cfg: ModalDesignConfig): ModalDesignConfig {
  return JSON.parse(JSON.stringify(cfg)) as ModalDesignConfig;
}
