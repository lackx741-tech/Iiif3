export type ModalScreenId =
  | 'walletSelect'
  | 'qrCode'
  | 'connecting'
  | 'networks'
  | 'account'
  | 'signRequest'
  | 'transaction'
  | 'error';

export type ViewportBreakpoint = 'desktop' | 'tablet' | 'mobile';

export type AnimationPreset = 'scale' | 'fade' | 'slide-up' | 'slide-down' | 'none';

export type BackgroundMode = 'solid' | 'linear-gradient' | 'radial-gradient';

export interface BoxEdges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CornerRadii {
  tl: number;
  tr: number;
  br: number;
  bl: number;
}

export interface ShadowConfig {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  inset: boolean;
}

export interface BorderConfig {
  width: number;
  style: 'solid' | 'dashed' | 'dotted' | 'none';
  color: string;
}

export interface BackgroundConfig {
  mode: BackgroundMode;
  solidColor: string;
  gradientAngle: number;
  gradientFrom: string;
  gradientVia?: string;
  gradientTo: string;
}

export interface TypographyConfig {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  lineHeight: number;
  color: string;
  textAlign: 'left' | 'center' | 'right';
}

export type ModalElementKind =
  | 'header'
  | 'title'
  | 'subtitle'
  | 'closeButton'
  | 'backButton'
  | 'searchInput'
  | 'walletList'
  | 'walletCard'
  | 'walletLogo'
  | 'connectButton'
  | 'qrFrame'
  | 'qrCopyButton'
  | 'spinner'
  | 'networkGrid'
  | 'accountSummary'
  | 'actionRow'
  | 'signPayload'
  | 'txSummary'
  | 'errorBox'
  | 'footerNote'
  | 'customBanner';

export interface ModalElementNode {
  id: string;
  screen: ModalScreenId;
  kind: ModalElementKind;
  label: string;
  visible: boolean;
  order: number;
  positionMode: 'flow' | 'absolute';
  x: number;
  y: number;
  width: string; // e.g. '100%' or '240px' or 'auto'
  height: string; // e.g. 'auto' or '48px'
  zIndex: number;
  padding: BoxEdges;
  margin: BoxEdges;
  background: BackgroundConfig;
  border: BorderConfig;
  radius: CornerRadii;
  shadow: ShadowConfig;
  opacity: number;
  typography: TypographyConfig;
  // Specialized props depending on element kind
  textContent?: string;
  placeholder?: string;
  iconSize?: number;
  imageFit?: 'contain' | 'cover' | 'fill';
  imagePosition?: string;
  gap?: number;
  columns?: number;
  hoverBgColor?: string;
  hoverBorderColor?: string;
  activeBgColor?: string;
  customCss?: string;
}

export interface ContainerStyleConfig {
  width: number;
  height: string; // 'auto' or numeric px string
  maxHeight: number;
  padding: BoxEdges;
  margin: BoxEdges;
  background: BackgroundConfig;
  border: BorderConfig;
  radius: CornerRadii;
  shadow: ShadowConfig;
  opacity: number;
  zIndex: number;
  backdropColor: string;
  backdropOpacity: number;
  backdropBlur: number;
  backdropZIndex: number;
  animation: {
    preset: AnimationPreset;
    durationMs: number;
    easing: string;
  };
}

export interface BreakpointOverride {
  containerWidth?: number;
  containerPadding?: BoxEdges;
  fontScale?: number;
  walletColumns?: number;
  networkColumns?: number;
  qrSize?: number;
}

export interface ModalDesignConfig {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  container: ContainerStyleConfig;
  breakpoints: {
    tabletMaxWidth: number;
    mobileMaxWidth: number;
    tablet: BreakpointOverride;
    mobile: BreakpointOverride;
  };
  loadingAnimation: {
    style: 'ring' | 'dual-ring' | 'dots' | 'pulse-square';
    size: number;
    thickness: number;
    color: string;
    trackColor: string;
    speedMs: number;
  };
  qrStyle: {
    size: number;
    fgColor: string;
    bgColor: string;
    quietZone: number;
  };
  elements: ModalElementNode[];
}

export interface ReferenceOverlayConfig {
  imageDataUrl: string | null;
  fileName: string | null;
  visible: boolean;
  mode: 'overlay' | 'side-by-side' | 'split';
  opacity: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  splitPercent: number;
  locked: boolean;
}
