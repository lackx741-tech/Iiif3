import JSZip from 'jszip';
import type { ModalDesignConfig, ModalElementNode } from '../design/types';
import {
  formatBackground,
  formatBorder,
  formatEdges,
  formatRadii,
  formatShadow,
} from '../design/styleUtils';

export interface ProductionBundleFiles {
  'modalforge-wallet-modal.iife.js': string;
  'modalforge-wallet-modal.css': string;
  'modalforge-wallet-modal.d.ts': string;
  'modal-design-config.json': string;
  'modalforge-sdk.ts': string;
  'index.html': string;
}

function elementCssBlock(el: ModalElementNode): string {
  const posRule =
    el.positionMode === 'absolute'
      ? `position: absolute; left: ${el.x}px; top: ${el.y}px;`
      : el.x !== 0 || el.y !== 0
      ? `position: relative; transform: translate(${el.x}px, ${el.y}px);`
      : `position: relative;`;

  const lines = [
    posRule,
    `width: ${el.width};`,
    `height: ${el.height};`,
    `padding: ${formatEdges(el.padding)};`,
    `margin: ${formatEdges(el.margin)};`,
    `background: ${formatBackground(el.background)};`,
    `border: ${formatBorder(el.border)};`,
    `border-radius: ${formatRadii(el.radius)};`,
    `box-shadow: ${formatShadow(el.shadow)};`,
    `opacity: ${el.opacity};`,
    `font-family: ${el.typography.fontFamily};`,
    `font-size: ${el.typography.fontSize}px;`,
    `font-weight: ${el.typography.fontWeight};`,
    `letter-spacing: ${el.typography.letterSpacing}px;`,
    `line-height: ${el.typography.lineHeight};`,
    `color: ${el.typography.color};`,
    `text-align: ${el.typography.textAlign};`,
    `z-index: ${el.zIndex};`,
    `box-sizing: border-box;`,
    `transition: background 150ms ease, border-color 150ms ease, transform 150ms ease;`,
  ];

  if (!el.visible) {
    lines.push('display: none;');
  }

  if (el.customCss && el.customCss.trim()) {
    lines.push(el.customCss.trim());
  }

  let css = `.mf-el-${el.id} {\n  ${lines.join('\n  ')}\n}`;

  if (el.kind === 'walletCard' && (el.hoverBgColor || el.hoverBorderColor)) {
    css += `\n.mf-el-${el.id}:hover {\n${
      el.hoverBgColor ? `  background: ${el.hoverBgColor};\n` : ''
    }${el.hoverBorderColor ? `  border-color: ${el.hoverBorderColor};\n` : ''}}`;
  }

  return css;
}

export function generateProductionCss(design: ModalDesignConfig): string {
  const c = design.container;
  const animMap = {
    scale: 'mfScaleIn',
    fade: 'mfFadeIn',
    'slide-up': 'mfSlideUp',
    'slide-down': 'mfSlideDown',
    none: 'none',
  };
  const animName = animMap[c.animation.preset];

  const backdropCss = `.mf-backdrop {
  position: fixed;
  inset: 0;
  z-index: ${c.backdropZIndex};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: ${c.backdropColor};
  opacity: 1;
  backdrop-filter: blur(${c.backdropBlur}px);
  -webkit-backdrop-filter: blur(${c.backdropBlur}px);
}
.mf-backdrop[data-mf-open="false"] {
  display: none;
}
.mf-backdrop-scrim {
  position: absolute;
  inset: 0;
  background: ${c.backdropColor};
  opacity: ${c.backdropOpacity};
}`;

  const modalCss = `.mf-modal {
  position: relative;
  width: ${c.width}px;
  max-width: 100%;
  height: ${c.height === 'auto' ? 'auto' : `${c.height}px`};
  max-height: ${c.maxHeight}px;
  padding: ${formatEdges(c.padding)};
  margin: ${formatEdges(c.margin)};
  background: ${formatBackground(c.background)};
  border: ${formatBorder(c.border)};
  border-radius: ${formatRadii(c.radius)};
  box-shadow: ${formatShadow(c.shadow)};
  opacity: ${c.opacity};
  z-index: ${c.zIndex};
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
  ${
    animName !== 'none'
      ? `animation: ${animName} ${c.animation.durationMs}ms ${c.animation.easing};`
      : ''
  }
}`;

  const layoutHelpers = `.mf-wallet-grid {
  display: grid;
  grid-template-columns: repeat(${design.elements.find((e) => e.kind === 'walletList')?.columns ?? 1}, minmax(0, 1fr));
  gap: ${design.elements.find((e) => e.kind === 'walletList')?.gap ?? 8}px;
}
.mf-network-grid {
  display: grid;
  grid-template-columns: repeat(${design.elements.find((e) => e.kind === 'networkGrid')?.columns ?? 2}, minmax(0, 1fr));
  gap: ${design.elements.find((e) => e.kind === 'networkGrid')?.gap ?? 8}px;
}
.mf-wallet-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  cursor: pointer;
}
.mf-wallet-btn-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.mf-spinner-ring {
  width: ${design.loadingAnimation.size}px;
  height: ${design.loadingAnimation.size}px;
  border-radius: 50%;
  border: ${design.loadingAnimation.thickness}px solid ${design.loadingAnimation.trackColor};
  border-top-color: ${design.loadingAnimation.color};
  animation: mfSpin ${design.loadingAnimation.speedMs}ms linear infinite;
  margin: 0 auto;
}`;

  const elementsCss = design.elements.map(elementCssBlock).join('\n\n');

  const tabletBp = design.breakpoints.tablet;
  const mobileBp = design.breakpoints.mobile;

  const responsiveCss = `@media (max-width: ${design.breakpoints.tabletMaxWidth}px) {
  .mf-modal {
    width: ${tabletBp.containerWidth ?? c.width}px;
    ${tabletBp.containerPadding ? `padding: ${formatEdges(tabletBp.containerPadding)};` : ''}
  }
  ${tabletBp.walletColumns ? `.mf-wallet-grid { grid-template-columns: repeat(${tabletBp.walletColumns}, minmax(0, 1fr)); }` : ''}
  ${tabletBp.networkColumns ? `.mf-network-grid { grid-template-columns: repeat(${tabletBp.networkColumns}, minmax(0, 1fr)); }` : ''}
}

@media (max-width: ${design.breakpoints.mobileMaxWidth}px) {
  .mf-modal {
    width: ${mobileBp.containerWidth ?? 346}px;
    ${mobileBp.containerPadding ? `padding: ${formatEdges(mobileBp.containerPadding)};` : ''}
  }
  ${mobileBp.walletColumns ? `.mf-wallet-grid { grid-template-columns: repeat(${mobileBp.walletColumns}, minmax(0, 1fr)); }` : ''}
  ${mobileBp.networkColumns ? `.mf-network-grid { grid-template-columns: repeat(${mobileBp.networkColumns}, minmax(0, 1fr)); }` : ''}
}`;

  const keyframes = `@keyframes mfFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes mfScaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
@keyframes mfSlideUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes mfSlideDown { from { opacity: 0; transform: translateY(-18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes mfSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;

  return `/* Generated by ModalForge Web3 Studio — ${design.name} */\n\n${keyframes}\n\n${backdropCss}\n\n${modalCss}\n\n${layoutHelpers}\n\n${elementsCss}\n\n${responsiveCss}\n`;
}

export function generateTypeDeclarations(): string {
  return `export type ModalScreenId =
  | 'walletSelect'
  | 'qrCode'
  | 'connecting'
  | 'networks'
  | 'account'
  | 'signRequest'
  | 'transaction'
  | 'error';

export interface ModalForgeInitOptions {
  projectId: string;
  chains?: number[];
  injectStyles?: boolean;
  appName?: string;
  appUrl?: string;
  designOverride?: Record<string, unknown>;
}

export interface SignTypedDataPayload {
  domain: {
    name: string;
    version: string;
    chainId: number;
    verifyingContract: string;
  };
  types: Record<string, Array<{ name: string; type: string }>>;
  primaryType: string;
  message: Record<string, unknown>;
}

export interface TransactionRequestParams {
  to: string;
  valueWeiHex?: string;
  data?: string;
  gas?: string;
}

export interface AddEthereumChainParams {
  chainId: string;
  chainName: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  rpcUrls: string[];
  blockExplorerUrls?: string[];
}

export interface ModalForgeState {
  isOpen: boolean;
  screen: ModalScreenId;
  address: string | null;
  chainId: number | null;
  walletName: string | null;
  wcUri: string | null;
  errorMessage: string | null;
}

export type ModalForgeEvent =
  | 'connect'
  | 'disconnect'
  | 'accountsChanged'
  | 'chainChanged'
  | 'error'
  | 'open'
  | 'close';

export interface ModalForgeInstance {
  open(screen?: ModalScreenId): void;
  close(): void;
  attach(selectorOrElement: string | HTMLElement): () => void;
  connectWalletConnect(): Promise<string | null>;
  disconnect(): Promise<void>;
  personalSign(message: string): Promise<string>;
  signTypedDataV4(payload: SignTypedDataPayload): Promise<string>;
  sendTransaction(tx: TransactionRequestParams): Promise<string>;
  switchChain(chainId: number): Promise<void>;
  addChain(params: AddEthereumChainParams): Promise<void>;
  getState(): ModalForgeState;
  on(event: ModalForgeEvent, listener: (payload: unknown) => void): () => void;
  destroy(): void;
}

export declare const ModalForgeWallet: {
  create(options: ModalForgeInitOptions): ModalForgeInstance;
};

export default ModalForgeWallet;
`;
}

export function generateProductionIife(design: ModalDesignConfig, cssText: string): string {
  const serializedDesign = JSON.stringify(design);
  const serializedCss = JSON.stringify(cssText);

  return `/*!
 * ModalForge Custom Web3 Wallet Modal & Client-Side Signing Engine (IIFE)
 * Design Preset: ${design.name}
 * Strictly client-side EIP-1193 / EIP-6963 / WalletConnect v2 / EIP-712.
 */
(function (global) {
  'use strict';

  var DESIGN_CONFIG = ${serializedDesign};
  var EMBEDDED_CSS = ${serializedCss};

  var CHAINS = [
    { id: 1, hexId: '0x1', name: 'Ethereum', color: '#627EEA' },
    { id: 11155111, hexId: '0xaa36a7', name: 'Sepolia', color: '#94A3B8' },
    { id: 137, hexId: '0x89', name: 'Polygon', color: '#8247E5' },
    { id: 42161, hexId: '0xa4b1', name: 'Arbitrum', color: '#28A0F0' },
    { id: 10, hexId: '0xa', name: 'Optimism', color: '#FF0420' },
    { id: 8453, hexId: '0x2105', name: 'Base', color: '#0052FF' }
  ];

  function toHex(strOrNum) {
    if (typeof strOrNum === 'number') {
      return '0x' + strOrNum.toString(16);
    }
    var bytes = new TextEncoder().encode(strOrNum);
    var hex = '0x';
    for (var i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function create(options) {
    var opts = options || {};
    var injectStyles = opts.injectStyles !== false;
    var projectId = opts.projectId || '';
    var listeners = {};
    var discoveredWallets = [];
    var activeProvider = null;
    var wcProvider = null;
    var rootEl = null;
    var styleEl = null;

    var state = {
      isOpen: false,
      screen: 'walletSelect',
      address: null,
      chainId: null,
      walletName: null,
      wcUri: null,
      errorMessage: null,
      search: ''
    };

    function emit(ev, data) {
      var arr = listeners[ev] || [];
      for (var i = 0; i < arr.length; i++) {
        try { arr[i](data); } catch (e) { console.error(e); }
      }
    }

    function on(ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
      return function () {
        listeners[ev] = (listeners[ev] || []).filter(function (f) { return f !== fn; });
      };
    }

    function scanProviders() {
      discoveredWallets = [];
      function onAnnounce(e) {
        if (!e || !e.detail || !e.detail.info || !e.detail.provider) return;
        var exists = discoveredWallets.some(function (w) { return w.id === e.detail.info.rdns; });
        if (!exists) {
          discoveredWallets.push({
            id: e.detail.info.rdns || e.detail.info.uuid,
            name: e.detail.info.name,
            icon: e.detail.info.icon,
            provider: e.detail.provider,
            installed: true
          });
          if (state.isOpen) render();
        }
      }
      window.addEventListener('eip6963:announceProvider', onAnnounce);
      window.dispatchEvent(new Event('eip6963:requestProvider'));
      setTimeout(function () {
        window.removeEventListener('eip6963:announceProvider', onAnnounce);
        if (discoveredWallets.length === 0 && window.ethereum) {
          discoveredWallets.push({
            id: 'window.ethereum',
            name: window.ethereum.isMetaMask ? 'MetaMask' : 'Browser Wallet',
            icon: '',
            provider: window.ethereum,
            installed: true
          });
          if (state.isOpen) render();
        }
      }, 150);
    }

    function attachProviderEvents(provider) {
      if (!provider || !provider.on) return;
      provider.on('accountsChanged', function (accounts) {
        if (!accounts || !accounts.length) {
          state.address = null;
          state.walletName = null;
          activeProvider = null;
          emit('disconnect', null);
        } else {
          state.address = accounts[0];
          emit('accountsChanged', accounts);
        }
        render();
      });
      provider.on('chainChanged', function (hex) {
        var cid = parseInt(hex, 16);
        state.chainId = cid;
        emit('chainChanged', cid);
        render();
      });
      provider.on('disconnect', function () {
        state.address = null;
        activeProvider = null;
        emit('disconnect', null);
        render();
      });
    }

    async function connectInjected(wallet) {
      state.screen = 'connecting';
      state.walletName = wallet.name;
      state.errorMessage = null;
      render();
      try {
        var accounts = await wallet.provider.request({ method: 'eth_requestAccounts' });
        var chainHex = await wallet.provider.request({ method: 'eth_chainId' });
        activeProvider = wallet.provider;
        attachProviderEvents(wallet.provider);
        state.address = accounts[0];
        state.chainId = parseInt(chainHex, 16) || 1;
        state.screen = 'account';
        emit('connect', { address: state.address, chainId: state.chainId, walletName: state.walletName });
        render();
        return state.address;
      } catch (err) {
        state.errorMessage = (err && err.message) || 'Wallet connection rejected.';
        state.screen = 'error';
        emit('error', err);
        render();
        return null;
      }
    }

    async function connectWalletConnect() {
      if (!projectId) {
        state.errorMessage = 'WalletConnect projectId is required in ModalForgeWallet.create({ projectId }).';
        state.screen = 'error';
        render();
        return null;
      }
      state.screen = 'connecting';
      state.errorMessage = null;
      render();
      try {
        var mod = await import('https://esm.sh/@walletconnect/ethereum-provider@2.26.2');
        var Provider = mod.EthereumProvider || mod.default;
        wcProvider = await Provider.init({
          projectId: projectId,
          chains: opts.chains && opts.chains.length ? opts.chains : [1],
          optionalChains: [1, 11155111, 137, 42161, 10, 8453],
          showQrModal: false,
          metadata: {
            name: opts.appName || document.title || 'Web3 App',
            description: 'Client-side WalletConnect v2 modal',
            url: opts.appUrl || window.location.origin,
            icons: []
          }
        });
        wcProvider.on('display_uri', function (uri) {
          state.wcUri = uri;
          state.screen = 'qrCode';
          render();
        });
        await wcProvider.connect();
        var accounts = await wcProvider.request({ method: 'eth_accounts' });
        var chainHex = await wcProvider.request({ method: 'eth_chainId' });
        activeProvider = wcProvider;
        attachProviderEvents(wcProvider);
        state.address = accounts[0];
        state.chainId = parseInt(chainHex, 16) || 1;
        state.walletName = 'WalletConnect v2';
        state.screen = 'account';
        emit('connect', { address: state.address, chainId: state.chainId, walletName: state.walletName });
        render();
        return state.address;
      } catch (err) {
        state.errorMessage = (err && err.message) || 'WalletConnect v2 connection failed.';
        state.screen = 'error';
        emit('error', err);
        render();
        return null;
      }
    }

    function requireProvider() {
      if (!activeProvider || !state.address) {
        throw new Error('No wallet connected.');
      }
      return activeProvider;
    }

    async function personalSign(message) {
      var provider = requireProvider();
      return await provider.request({
        method: 'personal_sign',
        params: [toHex(message), state.address]
      });
    }

    async function signTypedDataV4(payload) {
      var provider = requireProvider();
      return await provider.request({
        method: 'eth_signTypedData_v4',
        params: [state.address, JSON.stringify(payload)]
      });
    }

    async function sendTransaction(tx) {
      var provider = requireProvider();
      return await provider.request({
        method: 'eth_sendTransaction',
        params: [{
          from: state.address,
          to: tx.to,
          value: tx.valueWeiHex || '0x0',
          data: tx.data || '0x',
          gas: tx.gas
        }]
      });
    }

    async function switchChain(chainId) {
      var provider = requireProvider();
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: toHex(chainId) }]
      });
      state.chainId = chainId;
      render();
    }

    async function addChain(params) {
      var provider = requireProvider();
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [params]
      });
    }

    async function disconnect() {
      if (wcProvider && wcProvider.disconnect) {
        try { await wcProvider.disconnect(); } catch (e) {}
      }
      activeProvider = null;
      wcProvider = null;
      state.address = null;
      state.chainId = null;
      state.walletName = null;
      state.screen = 'walletSelect';
      emit('disconnect', null);
      render();
    }

    function getEl(kind) {
      return DESIGN_CONFIG.elements.find(function (e) {
        return e.screen === state.screen && e.kind === kind && e.visible;
      });
    }

    function ensureMounted() {
      if (injectStyles && !styleEl) {
        styleEl = document.createElement('style');
        styleEl.setAttribute('data-modalforge-styles', 'true');
        styleEl.textContent = EMBEDDED_CSS;
        document.head.appendChild(styleEl);
      }
      if (!rootEl) {
        rootEl = document.createElement('div');
        rootEl.className = 'mf-backdrop';
        rootEl.setAttribute('data-mf-open', 'false');
        document.body.appendChild(rootEl);
      }
    }

    function render() {
      if (!rootEl) return;
      rootEl.setAttribute('data-mf-open', state.isOpen ? 'true' : 'false');
      if (!state.isOpen) {
        rootEl.innerHTML = '';
        return;
      }

      var screenEls = DESIGN_CONFIG.elements
        .filter(function (e) { return e.screen === state.screen && e.visible; })
        .sort(function (a, b) { return a.order - b.order; });

      var modal = document.createElement('div');
      modal.className = 'mf-modal';

      var scrim = document.createElement('div');
      scrim.className = 'mf-backdrop-scrim';
      scrim.onclick = close;

      rootEl.innerHTML = '';
      rootEl.appendChild(scrim);
      rootEl.appendChild(modal);

      screenEls.forEach(function (el) {
        if (el.kind === 'walletCard' || el.kind === 'walletLogo') return;

        if (el.kind === 'title') {
          var h = document.createElement('h2');
          h.className = 'mf-el-' + el.id;
          h.textContent = el.textContent || '';
          modal.appendChild(h);
        } else if (el.kind === 'subtitle' || el.kind === 'footerNote' || el.kind === 'customBanner') {
          var p = document.createElement('p');
          p.className = 'mf-el-' + el.id;
          p.textContent = el.textContent || '';
          modal.appendChild(p);
        } else if (el.kind === 'closeButton') {
          var cb = document.createElement('button');
          cb.type = 'button';
          cb.className = 'mf-el-' + el.id;
          cb.textContent = '✕';
          cb.onclick = close;
          modal.appendChild(cb);
        } else if (el.kind === 'backButton') {
          var bb = document.createElement('button');
          bb.type = 'button';
          bb.className = 'mf-el-' + el.id;
          bb.textContent = '← ' + (el.textContent || 'Back');
          bb.onclick = function () {
            state.screen = state.address ? 'account' : 'walletSelect';
            render();
          };
          modal.appendChild(bb);
        } else if (el.kind === 'searchInput') {
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'mf-el-' + el.id;
          inp.placeholder = el.placeholder || 'Search wallets...';
          inp.value = state.search;
          inp.oninput = function (ev) {
            state.search = ev.target.value;
            render();
          };
          modal.appendChild(inp);
        } else if (el.kind === 'walletList') {
          var list = document.createElement('div');
          list.className = 'mf-wallet-grid mf-el-' + el.id;
          var cardDef = getEl('walletCard');
          var logoDef = getEl('walletLogo');
          var q = state.search.toLowerCase();
          var items = discoveredWallets.filter(function (w) {
            return !q || w.name.toLowerCase().indexOf(q) !== -1;
          });
          if (items.length === 0) {
            var emptyMsg = document.createElement('div');
            emptyMsg.style.fontSize = '12px';
            emptyMsg.style.opacity = '0.7';
            emptyMsg.style.padding = '8px 0';
            emptyMsg.textContent = 'No browser wallet extension detected — use WalletConnect v2 QR below.';
            list.appendChild(emptyMsg);
          }
          items.forEach(function (w) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mf-wallet-btn ' + (cardDef ? 'mf-el-' + cardDef.id : '');
            btn.onclick = function () { connectInjected(w); };
            var left = document.createElement('span');
            left.className = 'mf-wallet-btn-left';
            if (w.icon) {
              var img = document.createElement('img');
              img.src = w.icon;
              img.alt = w.name;
              img.className = logoDef ? 'mf-el-' + logoDef.id : '';
              img.style.width = ((logoDef && logoDef.iconSize) || 26) + 'px';
              img.style.height = ((logoDef && logoDef.iconSize) || 26) + 'px';
              left.appendChild(img);
            }
            var label = document.createElement('span');
            label.textContent = w.name;
            left.appendChild(label);
            var tag = document.createElement('span');
            tag.style.fontSize = '11px';
            tag.style.opacity = '0.7';
            tag.textContent = 'Detected';
            btn.appendChild(left);
            btn.appendChild(tag);
            list.appendChild(btn);
          });
          modal.appendChild(list);
        } else if (el.kind === 'connectButton') {
          var cbtn = document.createElement('button');
          cbtn.type = 'button';
          cbtn.className = 'mf-el-' + el.id;
          cbtn.textContent = el.textContent || 'Continue';
          cbtn.onclick = function () {
            if (state.screen === 'walletSelect') connectWalletConnect();
            else if (state.screen === 'error') {
              state.screen = state.address ? 'account' : 'walletSelect';
              render();
            }
          };
          modal.appendChild(cbtn);
        } else if (el.kind === 'qrFrame') {
          var qwrap = document.createElement('div');
          qwrap.className = 'mf-el-' + el.id;
          qwrap.style.marginLeft = 'auto';
          qwrap.style.marginRight = 'auto';
          qwrap.style.display = 'flex';
          qwrap.style.alignItems = 'center';
          qwrap.style.justifyContent = 'center';
          if (state.wcUri) {
            var qrImg = document.createElement('img');
            qrImg.alt = 'WalletConnect QR';
            qrImg.style.width = DESIGN_CONFIG.qrStyle.size + 'px';
            qrImg.style.height = DESIGN_CONFIG.qrStyle.size + 'px';
            import('https://esm.sh/qrcode@1.5.4').then(function (QR) {
              QR.toDataURL(state.wcUri, {
                width: DESIGN_CONFIG.qrStyle.size * 2,
                margin: DESIGN_CONFIG.qrStyle.quietZone,
                color: {
                  dark: DESIGN_CONFIG.qrStyle.fgColor,
                  light: DESIGN_CONFIG.qrStyle.bgColor
                }
              }).then(function (url) { qrImg.src = url; });
            });
            qwrap.appendChild(qrImg);
          } else {
            qwrap.textContent = 'Initializing WalletConnect v2 URI...';
          }
          modal.appendChild(qwrap);
        } else if (el.kind === 'qrCopyButton') {
          var cp = document.createElement('button');
          cp.type = 'button';
          cp.className = 'mf-el-' + el.id;
          cp.textContent = el.textContent || 'Copy WalletConnect URI';
          cp.onclick = function () {
            if (state.wcUri && navigator.clipboard) {
              navigator.clipboard.writeText(state.wcUri);
              cp.textContent = 'Copied!';
            }
          };
          modal.appendChild(cp);
        } else if (el.kind === 'spinner') {
          var sp = document.createElement('div');
          sp.className = 'mf-spinner-ring mf-el-' + el.id;
          modal.appendChild(sp);
        } else if (el.kind === 'networkGrid') {
          var ng = document.createElement('div');
          ng.className = 'mf-network-grid';
          CHAINS.forEach(function (ch) {
            var nb = document.createElement('button');
            nb.type = 'button';
            nb.className = 'mf-el-' + el.id;
            nb.textContent = ch.name + ' (' + ch.id + ')';
            nb.style.cursor = 'pointer';
            nb.onclick = function () { switchChain(ch.id); };
            ng.appendChild(nb);
          });
          modal.appendChild(ng);
        } else if (el.kind === 'accountSummary') {
          var acc = document.createElement('div');
          acc.className = 'mf-el-' + el.id;
          acc.textContent = (state.address || 'Not Connected') + ' · Chain ' + (state.chainId || '-');
          modal.appendChild(acc);
        } else if (el.kind === 'actionRow') {
          var row = document.createElement('div');
          row.style.display = 'grid';
          row.style.gridTemplateColumns = '1fr 1fr';
          row.style.gap = (el.gap || 8) + 'px';
          var swBtn = document.createElement('button');
          swBtn.type = 'button';
          swBtn.className = 'mf-el-' + el.id;
          swBtn.textContent = 'Switch Network';
          swBtn.onclick = function () { state.screen = 'networks'; render(); };
          var dcBtn = document.createElement('button');
          dcBtn.type = 'button';
          dcBtn.className = 'mf-el-' + el.id;
          dcBtn.textContent = 'Disconnect';
          dcBtn.onclick = disconnect;
          row.appendChild(swBtn);
          row.appendChild(dcBtn);
          modal.appendChild(row);
        } else if (el.kind === 'errorBox') {
          var errDiv = document.createElement('div');
          errDiv.className = 'mf-el-' + el.id;
          errDiv.textContent = state.errorMessage || 'Wallet error';
          modal.appendChild(errDiv);
        }
      });
    }

    function open(screen) {
      ensureMounted();
      scanProviders();
      state.isOpen = true;
      state.screen = screen || (state.address ? 'account' : 'walletSelect');
      emit('open', { screen: state.screen });
      render();
    }

    function close() {
      state.isOpen = false;
      emit('close', null);
      render();
    }

    function attach(selectorOrEl) {
      var target = typeof selectorOrEl === 'string'
        ? document.querySelector(selectorOrEl)
        : selectorOrEl;
      if (!target) throw new Error('ModalForgeWallet.attach: Element not found');
      var handler = function () { open(); };
      target.addEventListener('click', handler);
      return function () { target.removeEventListener('click', handler); };
    }

    function destroy() {
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
      rootEl = null;
      styleEl = null;
    }

    return {
      open: open,
      close: close,
      attach: attach,
      connectWalletConnect: connectWalletConnect,
      disconnect: disconnect,
      personalSign: personalSign,
      signTypedDataV4: signTypedDataV4,
      sendTransaction: sendTransaction,
      switchChain: switchChain,
      addChain: addChain,
      getState: function () { return Object.assign({}, state); },
      on: on,
      destroy: destroy
    };
  }

  global.ModalForgeWallet = { create: create };
})(typeof window !== 'undefined' ? window : this);
`;
}

export function generateReusableSdk(design: ModalDesignConfig): string {
  return `import designConfig from './modal-design-config.json';
import './modalforge-wallet-modal.css';
import type {
  ModalForgeInitOptions,
  ModalForgeInstance,
} from './modalforge-wallet-modal';

declare global {
  interface Window {
    ModalForgeWallet?: {
      create(options: ModalForgeInitOptions): ModalForgeInstance;
    };
  }
}

export const MODAL_DESIGN_PRESET = designConfig;

export function initCustomWalletModal(options: ModalForgeInitOptions): ModalForgeInstance {
  if (!window.ModalForgeWallet) {
    throw new Error(
      'Load modalforge-wallet-modal.iife.js before calling initCustomWalletModal(), or import the IIFE bundle.'
    );
  }
  return window.ModalForgeWallet.create({
    ...options,
    designOverride: options.designOverride ?? (designConfig as unknown as Record<string, unknown>),
  });
}

export const DESIGN_NAME = ${JSON.stringify(design.name)};
`;
}

export function generateVanillaHtmlExample(design: ModalDesignConfig): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${design.name} — Vanilla HTML Integration Example</title>
    <link rel="stylesheet" href="./modalforge-wallet-modal.css" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #0b0e14;
        color: #f8fafc;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .demo-panel {
        width: 480px;
        max-width: 92vw;
        padding: 28px;
        border: 1px solid #1e293b;
        border-radius: 14px;
        background: #111622;
      }
      button.primary {
        padding: 10px 18px;
        border-radius: 8px;
        border: 0;
        background: #2563eb;
        color: #fff;
        font-weight: 600;
        cursor: pointer;
      }
      button.secondary {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #0f172a;
        color: #e2e8f0;
        cursor: pointer;
      }
      pre {
        margin-top: 16px;
        padding: 12px;
        border-radius: 8px;
        background: #07090e;
        font-size: 12px;
        overflow-x: auto;
      }
    </style>
  </head>
  <body>
    <main class="demo-panel">
      <h1 style="margin: 0 0 8px; font-size: 20px;">${design.name} Integration</h1>
      <p style="margin: 0 0 18px; font-size: 14px; color: #94a3b8;">
        Your existing website button connected directly to your custom wallet modal and client-side EIP-1193 signing engine.
      </p>

      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button id="my-connect-wallet-btn" class="primary">Connect Wallet</button>
        <button id="sign-btn" class="secondary">personal_sign</button>
        <button id="switch-btn" class="secondary">Switch to Polygon</button>
      </div>

      <pre id="output">Status: Disconnected</pre>
    </main>

    <!-- 1. Load your exported production IIFE -->
    <script src="./modalforge-wallet-modal.iife.js"></script>
    <script>
      const out = document.getElementById('output');
      const connectBtn = document.getElementById('my-connect-wallet-btn');

      // 2. Initialize with your Reown / WalletConnect Cloud Project ID
      const walletModal = window.ModalForgeWallet.create({
        projectId: 'YOUR_WALLETCONNECT_PROJECT_ID',
        chains: [1, 137, 42161, 8453],
        injectStyles: false // already loaded via <link rel="stylesheet" />
      });

      // 3. Attach directly to your existing Connect Wallet button
      walletModal.attach('#my-connect-wallet-btn');

      walletModal.on('connect', (session) => {
        connectBtn.textContent = session.address.slice(0, 6) + '...' + session.address.slice(-4);
        out.textContent = 'Connected:\\n' + JSON.stringify(session, null, 2);
      });

      walletModal.on('disconnect', () => {
        connectBtn.textContent = 'Connect Wallet';
        out.textContent = 'Status: Disconnected';
      });

      document.getElementById('sign-btn').addEventListener('click', async () => {
        try {
          const sig = await walletModal.personalSign('Verify ownership with custom modal');
          out.textContent = 'Signature:\\n' + sig;
        } catch (err) {
          out.textContent = 'Error: ' + err.message;
        }
      });

      document.getElementById('switch-btn').addEventListener('click', async () => {
        try {
          await walletModal.switchChain(137);
          out.textContent = 'Switched to Polygon (137)';
        } catch (err) {
          out.textContent = 'Error: ' + err.message;
        }
      });
    </script>
  </body>
</html>
`;
}

export function generateAllBundleFiles(design: ModalDesignConfig): ProductionBundleFiles {
  const css = generateProductionCss(design);
  const iife = generateProductionIife(design, css);
  const dts = generateTypeDeclarations();
  const json = JSON.stringify(design, null, 2);
  const sdk = generateReusableSdk(design);
  const html = generateVanillaHtmlExample(design);

  return {
    'modalforge-wallet-modal.iife.js': iife,
    'modalforge-wallet-modal.css': css,
    'modalforge-wallet-modal.d.ts': dts,
    'modal-design-config.json': json,
    'modalforge-sdk.ts': sdk,
    'index.html': html,
  };
}

export async function downloadBundleZip(design: ModalDesignConfig): Promise<void> {
  const files = generateAllBundleFiles(design);
  const zip = new JSZip();
  Object.entries(files).forEach(([filename, content]) => {
    zip.file(filename, content);
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${design.id || 'modalforge-wallet'}-bundle.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
