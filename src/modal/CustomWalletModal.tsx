import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  LogOut,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ModalDesignConfig,
  ModalElementNode,
  ModalScreenId,
  ViewportBreakpoint,
} from '../design/types';
import {
  containerToStyle,
  elementToStyle,
  formatBackground,
  formatBorder,
  formatEdges,
  formatRadii,
  formatShadow,
} from '../design/styleUtils';
import { EVM_CHAINS, getChainMeta } from '../web3/networks';
import { useWeb3Engine } from '../web3/walletEngine';
import type { DiscoveredWallet } from '../web3/types';

interface CustomWalletModalProps {
  design: ModalDesignConfig;
  activeScreen: ModalScreenId;
  onNavigateScreen: (screen: ModalScreenId) => void;
  mode: 'edit' | 'preview';
  viewport: ViewportBreakpoint;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onMoveElementOrder?: (dragId: string, targetId: string) => void;
  onNudgeElementXY?: (id: string, x: number, y: number) => void;
  onCloseModal?: () => void;
}

export const CustomWalletModal: React.FC<CustomWalletModalProps> = ({
  design,
  activeScreen,
  onNavigateScreen,
  mode,
  viewport,
  selectedElementId,
  onSelectElement,
  onMoveElementOrder,
  onNudgeElementXY,
  onCloseModal,
}) => {
  const {
    wallets,
    connection,
    connectWallet,
    connectWalletConnectQr,
    disconnect,
    clearError,
    personalSign,
    signTypedDataV4,
    sendTransaction,
    switchChain,
    signMessageDraft,
    typedDataDraft,
    txDraft,
    activeRpcMethod,
  } = useWeb3Engine();

  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUri, setCopiedUri] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [sampleQrUrl, setSampleQrUrl] = useState<string>('');
  const [hoveredWalletId, setHoveredWalletId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [signingBusy, setSigningBusy] = useState(false);

  const dragXYRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Generate sample QR matching design.qrStyle for Edit / QR preview before live session URI arrives
  useEffect(() => {
    const uri =
      connection.wcUri ||
      'wc:8f4e2a1b9c7d3f5a0e2b4c6d8f1a3b5c7d9e0f2a4b6c8d0e@2?relay-protocol=irn&symKey=preview';
    QRCode.toDataURL(uri, {
      width: Math.max(160, design.qrStyle.size * 2),
      margin: design.qrStyle.quietZone,
      color: {
        dark: design.qrStyle.fgColor,
        light: design.qrStyle.bgColor,
      },
    })
      .then(setSampleQrUrl)
      .catch(() => {});
  }, [connection.wcUri, design.qrStyle.fgColor, design.qrStyle.bgColor, design.qrStyle.quietZone, design.qrStyle.size]);

  // Responsive overrides based on viewport
  const bpOverride = useMemo(() => {
    if (viewport === 'tablet') return design.breakpoints.tablet;
    if (viewport === 'mobile') return design.breakpoints.mobile;
    return undefined;
  }, [design.breakpoints.mobile, design.breakpoints.tablet, viewport]);

  const fontScale = bpOverride?.fontScale ?? 1;

  const screenElements = useMemo(() => {
    return design.elements
      .filter((el) => el.screen === activeScreen && (mode === 'edit' || el.visible))
      .sort((a, b) => a.order - b.order);
  }, [activeScreen, design.elements, mode]);

  const findEl = (kind: ModalElementNode['kind']) =>
    screenElements.find((e) => e.kind === kind);

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return wallets;
    return wallets.filter((w) => w.name.toLowerCase().includes(q));
  }, [searchQuery, wallets]);

  // Drag-offset handlers in Edit Mode
  useEffect(() => {
    if (mode !== 'edit') return;
    const onMove = (e: MouseEvent) => {
      const drag = dragXYRef.current;
      if (!drag || !onNudgeElementXY) return;
      const dx = Math.round(e.clientX - drag.startClientX);
      const dy = Math.round(e.clientY - drag.startClientY);
      onNudgeElementXY(drag.id, drag.origX + dx, drag.origY + dy);
    };
    const onUp = () => {
      dragXYRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [mode, onNudgeElementXY]);

  const handleWalletClick = async (w: DiscoveredWallet) => {
    if (mode === 'edit') {
      const cardEl = findEl('walletCard');
      if (cardEl) onSelectElement(cardEl.id);
      return;
    }
    if (w.kind === 'walletconnect' || !w.installed) {
      onNavigateScreen('qrCode');
      await connectWalletConnectQr(w.deepLinkPrefix);
      return;
    }
    onNavigateScreen('connecting');
    const ok = await connectWallet(w);
    if (ok) {
      onNavigateScreen('account');
    } else {
      onNavigateScreen('error');
    }
  };

  const handleCopyUri = async () => {
    const uri = connection.wcUri || 'wc:preview-pairing-uri@2?relay-protocol=irn';
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleCopyAddress = async () => {
    if (!connection.address) return;
    try {
      await navigator.clipboard.writeText(connection.address);
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleSignInWallet = async () => {
    if (mode === 'edit') return;
    setSigningBusy(true);
    try {
      const sig =
        activeRpcMethod === 'personal_sign'
          ? await personalSign(signMessageDraft)
          : await signTypedDataV4(typedDataDraft);
      if (!sig) {
        onNavigateScreen('error');
      }
    } finally {
      setSigningBusy(false);
    }
  };

  const handleSendTx = async () => {
    if (mode === 'edit') return;
    setSigningBusy(true);
    try {
      const hash = await sendTransaction(txDraft);
      if (!hash) {
        onNavigateScreen('error');
      }
    } finally {
      setSigningBusy(false);
    }
  };

  const wrapEditable = (
    el: ModalElementNode,
    children: React.ReactNode,
    extraClass = ''
  ) => {
    const isSelected = mode === 'edit' && selectedElementId === el.id;
    const isHidden = mode === 'edit' && !el.visible;

    return (
      <div
        key={el.id}
        data-mf-element={el.id}
        draggable={mode === 'edit' && el.positionMode === 'flow'}
        onDragStart={(e) => {
          if (mode !== 'edit') return;
          setDraggedId(el.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          if (mode !== 'edit') return;
          e.preventDefault();
        }}
        onDrop={(e) => {
          if (mode !== 'edit' || !draggedId || draggedId === el.id) return;
          e.preventDefault();
          onMoveElementOrder?.(draggedId, el.id);
          setDraggedId(null);
        }}
        onClick={(e) => {
          if (mode !== 'edit') return;
          e.stopPropagation();
          onSelectElement(el.id);
        }}
        onMouseDown={(e) => {
          if (mode !== 'edit' || !e.altKey) return;
          e.stopPropagation();
          dragXYRef.current = {
            id: el.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: el.x,
            origY: el.y,
          };
        }}
        title={
          mode === 'edit'
            ? `${el.label} — Click to edit CSS · Drag to reorder · Alt+Drag to offset X/Y`
            : undefined
        }
        className={`relative transition-shadow ${
          mode === 'edit' ? 'cursor-pointer' : ''
        } ${isHidden ? 'opacity-35 grayscale' : ''} ${extraClass}`}
        style={{
          ...(el.positionMode === 'absolute'
            ? { position: 'absolute', left: `${el.x}px`, top: `${el.y}px`, zIndex: el.zIndex }
            : {}),
          outline: isSelected ? '2px solid #3B82F6' : undefined,
          outlineOffset: isSelected ? '2px' : undefined,
        }}
      >
        {isSelected && (
          <span
            className="pointer-events-none absolute -top-5 left-0 z-50 rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white shadow-sm whitespace-nowrap"
          >
            {el.label}
          </span>
        )}
        {children}
      </div>
    );
  };

  const renderElement = (el: ModalElementNode): React.ReactNode => {
    const baseStyle = elementToStyle(el, fontScale);
    // For absolute elements, wrapEditable positions the outer wrapper so we reset inner absolute coords
    const innerStyle =
      el.positionMode === 'absolute'
        ? { ...baseStyle, position: 'relative' as const, left: undefined, top: undefined }
        : baseStyle;

    switch (el.kind) {
      case 'title':
        return wrapEditable(
          el,
          <h2 style={innerStyle}>{el.textContent || 'Modal Title'}</h2>
        );

      case 'subtitle':
        return wrapEditable(
          el,
          <p style={innerStyle}>{el.textContent || ''}</p>
        );

      case 'closeButton':
        return wrapEditable(
          el,
          <button
            type="button"
            onClick={() => {
              if (mode === 'preview') onCloseModal?.();
            }}
            style={{
              ...innerStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            aria-label="Close modal"
          >
            <X size={el.iconSize ?? 16} />
          </button>
        );

      case 'backButton':
        return wrapEditable(
          el,
          <button
            type="button"
            onClick={() => {
              if (mode === 'preview') {
                onNavigateScreen(connection.status === 'connected' ? 'account' : 'walletSelect');
              }
            }}
            style={{
              ...innerStyle,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={el.iconSize ?? 14} />
            <span>{el.textContent || 'Back'}</span>
          </button>
        );

      case 'searchInput':
        return wrapEditable(
          el,
          <div className="relative" style={{ margin: formatEdges(el.margin) }}>
            <Search
              size={el.iconSize ?? 15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: el.typography.color,
                opacity: 0.55,
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={el.placeholder || 'Search wallets...'}
              readOnly={mode === 'edit'}
              style={{
                ...innerStyle,
                margin: 0,
                outline: 'none',
              }}
            />
          </div>
        );

      case 'walletList': {
        const cardEl = findEl('walletCard');
        const logoEl = findEl('walletLogo');
        const cols = bpOverride?.walletColumns ?? el.columns ?? 1;
        const gap = el.gap ?? 8;

        return wrapEditable(
          el,
          <div
            style={{
              ...innerStyle,
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: `${gap}px`,
            }}
          >
            {filteredWallets.slice(0, 6).map((w) => {
              const cardStyle = cardEl ? elementToStyle(cardEl, fontScale) : {};
              const isHovered = hoveredWalletId === w.id;
              const logoStyle = logoEl ? elementToStyle(logoEl, fontScale) : {};
              const logoSize = logoEl?.iconSize ?? 26;

              return (
                <button
                  key={w.id}
                  type="button"
                  onMouseEnter={() => setHoveredWalletId(w.id)}
                  onMouseLeave={() => setHoveredWalletId(null)}
                  onClick={(e) => {
                    if (mode === 'edit') {
                      e.stopPropagation();
                      if (cardEl) onSelectElement(cardEl.id);
                      return;
                    }
                    handleWalletClick(w);
                  }}
                  style={{
                    ...cardStyle,
                    background:
                      isHovered && cardEl?.hoverBgColor
                        ? cardEl.hoverBgColor
                        : cardStyle.background,
                    borderColor:
                      isHovered && cardEl?.hoverBorderColor
                        ? cardEl.hoverBorderColor
                        : undefined,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      onClick={(e) => {
                        if (mode === 'edit' && logoEl) {
                          e.stopPropagation();
                          onSelectElement(logoEl.id);
                        }
                      }}
                      style={{
                        ...logoStyle,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={w.icon}
                        alt={w.name}
                        referrerPolicy="no-referrer"
                        style={{
                          width: `${logoSize}px`,
                          height: `${logoSize}px`,
                          objectFit: logoEl?.imageFit || 'contain',
                          objectPosition: logoEl?.imagePosition || 'center',
                          borderRadius: '4px',
                        }}
                      />
                    </span>
                    <span className="truncate">{w.name}</span>
                  </span>
                  <span
                    className="text-[11px] font-medium shrink-0"
                    style={{ opacity: w.installed ? 0.95 : 0.55 }}
                  >
                    {w.installed ? 'Detected' : w.kind === 'walletconnect' ? 'QR' : 'Connect'}
                  </span>
                </button>
              );
            })}
          </div>
        );
      }

      // walletCard and walletLogo are rendered inside walletList so they don't duplicate
      case 'walletCard':
      case 'walletLogo':
        return null;

      case 'connectButton':
        return wrapEditable(
          el,
          <button
            type="button"
            disabled={signingBusy}
            onClick={() => {
              if (mode === 'edit') return;
              if (activeScreen === 'walletSelect') {
                onNavigateScreen('qrCode');
                connectWalletConnectQr();
              } else if (activeScreen === 'signRequest') {
                handleSignInWallet();
              } else if (activeScreen === 'transaction') {
                handleSendTx();
              } else if (activeScreen === 'error') {
                clearError();
                onNavigateScreen(connection.address ? 'account' : 'walletSelect');
              }
            }}
            style={{
              ...innerStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: signingBusy ? 'wait' : 'pointer',
            }}
          >
            {signingBusy ? 'Waiting for Wallet...' : el.textContent || 'Continue'}
          </button>
        );

      case 'qrFrame': {
        const qrImgSrc = connection.wcQrDataUrl || sampleQrUrl;
        const size = bpOverride?.qrSize ?? design.qrStyle.size;
        return wrapEditable(
          el,
          <div className="flex justify-center">
            <div
              style={{
                ...innerStyle,
                width: `${Math.max(size + el.padding.left + el.padding.right, Number.parseInt(el.width, 10) || size)}px`,
                height: `${Math.max(size + el.padding.top + el.padding.bottom, Number.parseInt(el.height, 10) || size)}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {qrImgSrc ? (
                <img
                  src={qrImgSrc}
                  alt="WalletConnect v2 Pairing QR"
                  style={{ width: `${size}px`, height: `${size}px`, borderRadius: '6px' }}
                />
              ) : (
                <span className="text-xs text-slate-500">Generating QR...</span>
              )}
            </div>
          </div>
        );
      }

      case 'qrCopyButton':
        return wrapEditable(
          el,
          <button
            type="button"
            onClick={() => {
              if (mode === 'preview') handleCopyUri();
            }}
            style={{
              ...innerStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
            }}
          >
            {copiedUri ? <Check size={15} /> : <Copy size={15} />}
            <span>{copiedUri ? 'Copied Pairing URI' : el.textContent || 'Copy URI'}</span>
          </button>
        );

      case 'spinner': {
        const anim = design.loadingAnimation;
        return wrapEditable(
          el,
          <div
            className="flex items-center justify-center"
            style={{ margin: formatEdges(el.margin) }}
          >
            {anim.style === 'dots' ? (
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    style={{
                      width: `${Math.max(8, Math.round(anim.size / 4))}px`,
                      height: `${Math.max(8, Math.round(anim.size / 4))}px`,
                      borderRadius: '999px',
                      backgroundColor: anim.color,
                      animation: `mfFadeIn ${anim.speedMs}ms ease-in-out ${idx * 160}ms infinite alternate`,
                    }}
                  />
                ))}
              </div>
            ) : anim.style === 'pulse-square' ? (
              <div
                style={{
                  width: `${anim.size}px`,
                  height: `${anim.size}px`,
                  borderRadius: '10px',
                  border: `${anim.thickness}px solid ${anim.color}`,
                  animation: `mfSpin ${anim.speedMs * 1.6}ms linear infinite`,
                }}
              />
            ) : (
              <div
                style={{
                  width: `${anim.size}px`,
                  height: `${anim.size}px`,
                  borderRadius: '50%',
                  border: `${anim.thickness}px solid ${anim.trackColor}`,
                  borderTopColor: anim.color,
                  borderBottomColor: anim.style === 'dual-ring' ? anim.color : anim.trackColor,
                  animation: `mfSpin ${anim.speedMs}ms linear infinite`,
                }}
              />
            )}
          </div>
        );
      }

      case 'networkGrid': {
        const cols = bpOverride?.networkColumns ?? el.columns ?? 2;
        const gap = el.gap ?? 8;
        const activeChainId = connection.chainId ?? 1;
        return wrapEditable(
          el,
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: `${gap}px`,
            }}
          >
            {EVM_CHAINS.map((chain) => {
              const isActive = chain.id === activeChainId;
              return (
                <button
                  key={chain.id}
                  type="button"
                  onClick={() => {
                    if (mode === 'preview') {
                      switchChain(chain.id);
                    }
                  }}
                  style={{
                    ...innerStyle,
                    borderColor: isActive ? '#3B82F6' : el.border.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    cursor: 'pointer',
                  }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: chain.badgeColor,
                        flexShrink: 0,
                      }}
                    />
                    <span className="truncate">{chain.shortName}</span>
                  </span>
                  <span className="font-mono text-[10px] opacity-60 tabular-nums">
                    {chain.id}
                  </span>
                </button>
              );
            })}
          </div>
        );
      }

      case 'accountSummary': {
        const addr = connection.address || '0x71C7...9A4E (Not Connected)';
        const shortAddr = connection.address
          ? `${connection.address.slice(0, 6)}...${connection.address.slice(-4)}`
          : addr;
        const chainMeta = getChainMeta(connection.chainId ?? 1);
        return wrapEditable(
          el,
          <div style={innerStyle}>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400 shrink-0">
                  <Wallet size={18} />
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-sm font-semibold truncate">{shortAddr}</div>
                  <div className="text-xs opacity-65">
                    {connection.walletName || 'No active session'} ·{' '}
                    {chainMeta?.shortName || `Chain ${connection.chainId ?? 1}`}
                  </div>
                </div>
              </div>
              {connection.address && (
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="p-1.5 rounded hover:bg-white/10"
                  title="Copy address"
                >
                  {copiedAddr ? <Check size={14} /> : <Copy size={14} />}
                </button>
              )}
            </div>
            <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
              <span className="text-xs opacity-65">Native Balance</span>
              <span className="font-mono text-base font-semibold tabular-nums">
                {connection.balanceFormatted ?? '0.0000'} {connection.balanceSymbol}
              </span>
            </div>
          </div>
        );
      }

      case 'actionRow':
        return wrapEditable(
          el,
          <div className="grid grid-cols-2" style={{ gap: `${el.gap ?? 8}px` }}>
            <button
              type="button"
              onClick={() => mode === 'preview' && onNavigateScreen('networks')}
              style={{ ...innerStyle, cursor: 'pointer' }}
            >
              Switch Network
            </button>
            <button
              type="button"
              onClick={() => mode === 'preview' && onNavigateScreen('signRequest')}
              style={{ ...innerStyle, cursor: 'pointer' }}
            >
              Sign Message
            </button>
            <button
              type="button"
              onClick={() => mode === 'preview' && onNavigateScreen('transaction')}
              style={{ ...innerStyle, cursor: 'pointer' }}
            >
              Send Tx
            </button>
            <button
              type="button"
              onClick={async () => {
                if (mode === 'preview') {
                  await disconnect();
                  onNavigateScreen('walletSelect');
                }
              }}
              style={{
                ...innerStyle,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <LogOut size={14} />
              <span>Disconnect</span>
            </button>
          </div>
        );

      case 'signPayload':
        return wrapEditable(
          el,
          <div style={innerStyle}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider opacity-65">
                {activeRpcMethod}
              </span>
              <span className="flex items-center gap-1 text-[11px] opacity-75">
                <ShieldCheck size={13} />
                EIP-1193
              </span>
            </div>
            <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all max-h-36 overflow-y-auto opacity-90">
              {activeRpcMethod === 'personal_sign'
                ? signMessageDraft
                : JSON.stringify(typedDataDraft, null, 2)}
            </pre>
            {connection.lastSignature && (
              <div className="mt-3 pt-2 border-t border-white/10 font-mono text-[11px] break-all">
                <div className="opacity-65 mb-0.5">
                  Returned Signature ({connection.lastSignatureVerified ? 'Viem Verified' : 'Recorded'}):
                </div>
                <div className="text-emerald-400">{connection.lastSignature}</div>
              </div>
            )}
          </div>
        );

      case 'txSummary':
        return wrapEditable(
          el,
          <div style={innerStyle}>
            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between gap-2">
                <span className="opacity-65">Method</span>
                <span>eth_sendTransaction</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-65">To</span>
                <span className="truncate max-w-[200px]">{txDraft.to}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-65">Value</span>
                <span className="tabular-nums">{txDraft.valueEth} {connection.balanceSymbol}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-65">Data</span>
                <span className="truncate max-w-[180px]">{txDraft.dataHex || '0x'}</span>
              </div>
            </div>
            {connection.lastTxHash && (
              <div className="mt-3 pt-2 border-t border-white/10 font-mono text-[11px] break-all text-emerald-400 flex items-center gap-1.5">
                <Send size={12} className="shrink-0" />
                <span>Tx: {connection.lastTxHash}</span>
                <ExternalLink size={11} className="shrink-0" />
              </div>
            )}
          </div>
        );

      case 'errorBox':
        return wrapEditable(
          el,
          <div style={innerStyle}>
            <div className="flex justify-center mb-2 text-red-400">
              <AlertTriangle size={24} />
            </div>
            <div className="font-semibold mb-1">
              {connection.errorCode ? `RPC Error ${connection.errorCode}` : 'Wallet Request Error'}
            </div>
            <div className="text-xs opacity-80 break-words">
              {connection.errorMessage ||
                'Sample error preview: User rejected the request (EIP-1193 code 4001).'}
            </div>
          </div>
        );

      case 'footerNote':
        return wrapEditable(
          el,
          <p style={innerStyle}>{el.textContent || ''}</p>
        );

      case 'customBanner':
        return wrapEditable(
          el,
          <div style={innerStyle}>{el.textContent || 'Custom Element Block'}</div>
        );

      default:
        return null;
    }
  };

  const modalBoxStyle = containerToStyle(
    design.container,
    bpOverride?.containerWidth,
    bpOverride?.containerPadding
  );

  // Inject any custom CSS from individual elements dynamically
  const elementCustomCss = useMemo(() => {
    return screenElements
      .filter((el) => el.customCss && el.customCss.trim().length > 0)
      .map((el) => `[data-mf-element="${el.id}"] > * { ${el.customCss} }`)
      .join('\n');
  }, [screenElements]);

  return (
    <div
      className="relative flex items-center justify-center w-full h-full"
      onClick={() => {
        if (mode === 'edit') onSelectElement(null);
      }}
    >
      {elementCustomCss && <style>{elementCustomCss}</style>}

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={design.name}
        style={{
          ...modalBoxStyle,
          outline: mode === 'edit' && selectedElementId === 'CONTAINER' ? '2px solid #3B82F6' : undefined,
          outlineOffset: '3px',
        }}
        onClick={(e) => {
          if (mode === 'edit') {
            e.stopPropagation();
            onSelectElement('CONTAINER');
          }
        }}
      >
        {screenElements.map((el) => renderElement(el))}
      </div>
    </div>
  );
};
