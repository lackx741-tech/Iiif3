import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Monitor,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Undo2,
  Upload,
  Wallet,
} from 'lucide-react';
import { DESIGN_PRESETS, cloneDesignConfig } from './design/presets';
import type {
  ModalDesignConfig,
  ModalElementNode,
  ModalScreenId,
  ReferenceOverlayConfig,
  ViewportBreakpoint,
} from './design/types';
import { InspectorPanel } from './designer/InspectorPanel';
import { ReferenceOverlayControls } from './designer/ReferenceOverlayControls';
import { ExportStudio } from './export/ExportStudio';
import { CustomWalletModal } from './modal/CustomWalletModal';
import { SigningWorkbench } from './web3/SigningWorkbench';
import { Web3EngineProvider, useWeb3Engine } from './web3/walletEngine';

const DESIGN_STORAGE_KEY = 'modalforge_saved_design_v1';

const SCREEN_TABS: Array<{ id: ModalScreenId; label: string }> = [
  { id: 'walletSelect', label: 'Wallets' },
  { id: 'qrCode', label: 'QR Code' },
  { id: 'connecting', label: 'Connecting' },
  { id: 'networks', label: 'Networks' },
  { id: 'account', label: 'Account' },
  { id: 'signRequest', label: 'Signing' },
  { id: 'transaction', label: 'Transaction' },
  { id: 'error', label: 'Error' },
];

function loadInitialDesign(): ModalDesignConfig {
  try {
    const raw = localStorage.getItem(DESIGN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ModalDesignConfig;
      if (parsed && parsed.container && Array.isArray(parsed.elements)) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid saved JSON
  }
  return cloneDesignConfig(DESIGN_PRESETS[0]);
}

function StudioShell() {
  const { connection } = useWeb3Engine();

  const [workspace, setWorkspace] = useState<'designer' | 'engine' | 'export'>('designer');
  const [design, setDesign] = useState<ModalDesignConfig>(loadInitialDesign);
  const [history, setHistory] = useState<ModalDesignConfig[]>([]);
  const [activeScreen, setActiveScreen] = useState<ModalScreenId>('walletSelect');
  const [canvasMode, setCanvasMode] = useState<'edit' | 'preview'>('edit');
  const [viewport, setViewport] = useState<ViewportBreakpoint>('desktop');
  const [selectedElementId, setSelectedElementId] = useState<string | null>('ws-card');
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Live floating overlay test modal triggered by Top Bar "Connect Wallet" button
  const [liveOverlayOpen, setLiveOverlayOpen] = useState(false);
  const [liveOverlayScreen, setLiveOverlayScreen] = useState<ModalScreenId>('walletSelect');

  const [overlay, setOverlay] = useState<ReferenceOverlayConfig>({
    imageDataUrl: null,
    fileName: null,
    visible: false,
    mode: 'overlay',
    opacity: 0.45,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    splitPercent: 50,
    locked: true,
  });

  const jsonImportRef = useRef<HTMLInputElement>(null);

  const updateDesign = useCallback((updater: (prev: ModalDesignConfig) => ModalDesignConfig) => {
    setDesign((prev) => {
      setHistory((h) => [cloneDesignConfig(prev), ...h].slice(0, 25));
      return updater(prev);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const [latest, ...rest] = h;
      setDesign(latest);
      return rest;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (
          document.activeElement?.tagName !== 'INPUT' &&
          document.activeElement?.tagName !== 'TEXTAREA'
        ) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  const handleSaveDesign = () => {
    try {
      localStorage.setItem(DESIGN_STORAGE_KEY, JSON.stringify(design));
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 1600);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleRestoreSaved = () => {
    try {
      const raw = localStorage.getItem(DESIGN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ModalDesignConfig;
        if (parsed && parsed.container && Array.isArray(parsed.elements)) {
          updateDesign(() => parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    updateDesign(() => cloneDesignConfig(DESIGN_PRESETS[0]));
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ModalDesignConfig;
        if (parsed && parsed.container && Array.isArray(parsed.elements)) {
          updateDesign(() => parsed);
        }
      } catch {
        // ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleMoveElementOrder = (dragId: string, targetId: string) => {
    updateDesign((prev) => {
      const dragEl = prev.elements.find((e) => e.id === dragId);
      const targetEl = prev.elements.find((e) => e.id === targetId);
      if (!dragEl || !targetEl) return prev;
      return {
        ...prev,
        elements: prev.elements.map((e) => {
          if (e.id === dragId) return { ...e, order: targetEl.order };
          if (e.id === targetId) return { ...e, order: dragEl.order };
          return e;
        }),
      };
    });
  };

  const handleNudgeElementXY = (id: string, x: number, y: number) => {
    setDesign((prev) => ({
      ...prev,
      elements: prev.elements.map((e) => (e.id === id ? { ...e, x, y } : e)),
    }));
  };

  const handleAddCustomElement = () => {
    const screenCount = design.elements.filter((e) => e.screen === activeScreen).length;
    const newEl: ModalElementNode = {
      id: `custom-${Date.now().toString(36)}`,
      screen: activeScreen,
      kind: 'customBanner',
      label: 'Custom Text Block',
      visible: true,
      order: screenCount + 1,
      positionMode: 'flow',
      x: 0,
      y: 0,
      width: '100%',
      height: 'auto',
      zIndex: 2,
      padding: { top: 10, right: 12, bottom: 10, left: 12 },
      margin: { top: 6, right: 0, bottom: 6, left: 0 },
      background: {
        mode: 'solid',
        solidColor: '#181E2B',
        gradientAngle: 135,
        gradientFrom: '#181E2B',
        gradientTo: '#181E2B',
      },
      border: { width: 1, style: 'solid', color: '#273042' },
      radius: { tl: 10, tr: 10, br: 10, bl: 10 },
      shadow: { x: 0, y: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)', inset: false },
      opacity: 1,
      typography: {
        fontFamily: "'DM Sans', sans-serif",
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: 0,
        lineHeight: 1.4,
        color: '#CBD5E1',
        textAlign: 'center',
      },
      textContent: 'Custom modal block — edit copy & CSS on the right',
    };

    updateDesign((prev) => ({
      ...prev,
      elements: [...prev.elements, newEl],
    }));
    setSelectedElementId(newEl.id);
  };

  const handleDeleteElement = (id: string) => {
    updateDesign((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => e.id !== id),
    }));
    if (selectedElementId === id) setSelectedElementId(null);
  };

  const openLiveModal = (screen?: ModalScreenId) => {
    setLiveOverlayScreen(screen || (connection.address ? 'account' : 'walletSelect'));
    setLiveOverlayOpen(true);
  };

  const frameWidthClass =
    viewport === 'mobile'
      ? 'w-[390px] min-h-[680px]'
      : viewport === 'tablet'
      ? 'w-[768px] min-h-[680px]'
      : 'w-full h-full';

  return (
    <div className="flex h-screen flex-col bg-[#0B0E14] text-slate-100 overflow-hidden">
      {/* 3-Zone Top Bar */}
      <header className="flex items-center justify-between gap-8 border-b border-slate-800/80 bg-[#0D1017] px-6 py-3 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setWorkspace('designer');
          }}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ModalForge Studio
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-400">
          <button
            type="button"
            onClick={() => setWorkspace('designer')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              workspace === 'designer' ? 'text-white underline underline-offset-8 decoration-blue-500' : 'hover:text-slate-200'
            }`}
          >
            Modal Designer
          </button>
          <button
            type="button"
            onClick={() => setWorkspace('engine')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              workspace === 'engine' ? 'text-white underline underline-offset-8 decoration-blue-500' : 'hover:text-slate-200'
            }`}
          >
            Signing Engine
          </button>
          <button
            type="button"
            onClick={() => setWorkspace('export')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              workspace === 'export' ? 'text-white underline underline-offset-8 decoration-blue-500' : 'hover:text-slate-200'
            }`}
          >
            Export Bundle
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => openLiveModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Wallet size={14} />
            <span>
              {connection.address
                ? `${connection.address.slice(0, 6)}...${connection.address.slice(-4)}`
                : 'Connect Wallet'}
            </span>
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {workspace === 'designer' && (
          <div className="flex h-full flex-col">
            {/* Designer Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#10141D] px-4 py-2 shrink-0">
              {/* Screen Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto">
                {SCREEN_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(tab.id);
                      setSelectedElementId(null);
                    }}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      activeScreen === tab.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Right Toolbar Controls: Mode, Responsive, Presets, Save/Restore */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded border border-slate-800 bg-slate-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setCanvasMode('edit')}
                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      canvasMode === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Pencil size={12} />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasMode('preview')}
                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      canvasMode === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Play size={12} />
                    Live Preview
                  </button>
                </div>

                {/* Viewport Breakpoints */}
                <div className="flex items-center rounded border border-slate-800 bg-slate-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewport('desktop')}
                    className={`rounded p-1.5 ${
                      viewport === 'desktop' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Desktop viewport"
                  >
                    <Monitor size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport('tablet')}
                    className={`rounded p-1.5 ${
                      viewport === 'tablet' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Tablet viewport (768px)"
                  >
                    <Tablet size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport('mobile')}
                    className={`rounded p-1.5 ${
                      viewport === 'mobile' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Mobile viewport (390px)"
                  >
                    <Smartphone size={13} />
                  </button>
                </div>

                {/* Preset Selector */}
                <select
                  value={design.id}
                  onChange={(e) => {
                    const found = DESIGN_PRESETS.find((p) => p.id === e.target.value);
                    if (found) updateDesign(() => cloneDesignConfig(found));
                  }}
                  className="rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-slate-200 outline-none"
                  title="Switch starter preset"
                >
                  {DESIGN_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      Preset: {p.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-slate-300 hover:border-slate-600 disabled:opacity-40"
                  title="Undo (Ctrl+Z)"
                >
                  <Undo2 size={12} />
                </button>

                <button
                  type="button"
                  onClick={handleSaveDesign}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
                >
                  {savedFeedback ? <Check size={12} className="text-emerald-400" /> : <Save size={12} />}
                  <span>{savedFeedback ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestoreSaved}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 whitespace-nowrap"
                  title="Restore saved design"
                >
                  <RotateCcw size={12} />
                  <span>Restore</span>
                </button>

                <input
                  ref={jsonImportRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => jsonImportRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 whitespace-nowrap"
                  title="Import design JSON"
                >
                  <Upload size={12} />
                  <span>Import JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspace('export')}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download size={12} />
                  <span>Export</span>
                </button>
              </div>
            </div>

            {/* Reference Screenshot Overlay Controls */}
            <ReferenceOverlayControls overlay={overlay} onChange={setOverlay} />

            {/* Main Split Canvas + Right Inspector */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Visual Editing Canvas */}
              <main className="relative flex-1 overflow-auto studio-canvas-grid p-6 flex items-center justify-center">
                <div
                  className={`relative flex items-center justify-center transition-all ${frameWidthClass} ${
                    viewport !== 'desktop'
                      ? 'rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden'
                      : ''
                  }`}
                >
                  {/* Simulated Page Backdrop matching container backdrop settings */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundColor: design.container.backdropColor,
                      opacity: design.container.backdropOpacity,
                      backdropFilter: `blur(${design.container.backdropBlur}px)`,
                    }}
                  />

                  {/* Side-by-Side Comparison */}
                  {overlay.imageDataUrl && overlay.visible && overlay.mode === 'side-by-side' ? (
                    <div className="relative z-10 flex flex-wrap items-center justify-center gap-8 w-full">
                      <div className="flex flex-col items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">Reference Screenshot</span>
                        <img
                          src={overlay.imageDataUrl}
                          alt="Reference design"
                          style={{
                            transform: `scale(${overlay.scale}) translate(${overlay.offsetX}px, ${overlay.offsetY}px)`,
                            maxWidth: '440px',
                            maxHeight: '620px',
                            objectFit: 'contain',
                          }}
                          className="rounded border border-slate-700 shadow-lg"
                        />
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <span className="font-mono text-[11px] text-blue-400">Live Custom Modal</span>
                        <CustomWalletModal
                          design={design}
                          activeScreen={activeScreen}
                          onNavigateScreen={setActiveScreen}
                          mode={canvasMode}
                          viewport={viewport}
                          selectedElementId={selectedElementId}
                          onSelectElement={setSelectedElementId}
                          onMoveElementOrder={handleMoveElementOrder}
                          onNudgeElementXY={handleNudgeElementXY}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 w-full h-full flex items-center justify-center">
                      <CustomWalletModal
                        design={design}
                        activeScreen={activeScreen}
                        onNavigateScreen={setActiveScreen}
                        mode={canvasMode}
                        viewport={viewport}
                        selectedElementId={selectedElementId}
                        onSelectElement={setSelectedElementId}
                        onMoveElementOrder={handleMoveElementOrder}
                        onNudgeElementXY={handleNudgeElementXY}
                      />

                      {/* Onion-skin / Split Screenshot Overlay */}
                      {overlay.imageDataUrl && overlay.visible && (
                        <div
                          className={`absolute inset-0 flex items-center justify-center ${
                            overlay.locked ? 'pointer-events-none' : ''
                          }`}
                          style={{
                            zIndex: 10050,
                            opacity: overlay.mode === 'overlay' ? overlay.opacity : 1,
                            clipPath:
                              overlay.mode === 'split'
                                ? `inset(0 ${100 - overlay.splitPercent}% 0 0)`
                                : undefined,
                          }}
                        >
                          <img
                            src={overlay.imageDataUrl}
                            alt="Reference overlay"
                            style={{
                              transform: `scale(${overlay.scale}) translate(${overlay.offsetX}px, ${overlay.offsetY}px)`,
                              maxWidth: '90%',
                              maxHeight: '90%',
                              objectFit: 'contain',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Viewport dimension indicator */}
                  <div className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[11px] text-slate-400">
                    {viewport === 'desktop'
                      ? 'Desktop 1440px+'
                      : viewport === 'tablet'
                      ? 'Tablet 768px'
                      : 'Mobile 390px'}{' '}
                    · {canvasMode === 'edit' ? 'Edit Mode (Click element or Alt+Drag to offset)' : 'Interactive Live Preview'}
                  </div>
                </div>
              </main>

              {/* Right Visual Inspector */}
              <div className="w-[345px] shrink-0 h-full overflow-hidden">
                <InspectorPanel
                  design={design}
                  activeScreen={activeScreen}
                  viewport={viewport}
                  selectedElementId={selectedElementId}
                  onSelectElement={setSelectedElementId}
                  onUpdateDesign={updateDesign}
                  onAddCustomElement={handleAddCustomElement}
                  onDeleteElement={handleDeleteElement}
                />
              </div>
            </div>
          </div>
        )}

        {workspace === 'engine' && (
          <SigningWorkbench
            onOpenCustomModal={(screen) => openLiveModal(screen)}
          />
        )}

        {workspace === 'export' && <ExportStudio design={design} />}
      </div>

      {/* Live Production Modal Overlay when triggered by Top Bar "Connect Wallet" */}
      {liveOverlayOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: design.container.backdropZIndex }}
        >
          <div
            className="absolute inset-0"
            onClick={() => setLiveOverlayOpen(false)}
            style={{
              backgroundColor: design.container.backdropColor,
              opacity: design.container.backdropOpacity,
              backdropFilter: `blur(${design.container.backdropBlur}px)`,
            }}
          />
          <div className="relative" style={{ zIndex: design.container.zIndex }}>
            <CustomWalletModal
              design={design}
              activeScreen={liveOverlayScreen}
              onNavigateScreen={setLiveOverlayScreen}
              mode="preview"
              viewport="desktop"
              selectedElementId={null}
              onSelectElement={() => {}}
              onCloseModal={() => setLiveOverlayOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Web3EngineProvider>
      <StudioShell />
    </Web3EngineProvider>
  );
}
