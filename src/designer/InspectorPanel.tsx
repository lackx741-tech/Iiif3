import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import type {
  AnimationPreset,
  BackgroundConfig,
  BorderConfig,
  BoxEdges,
  CornerRadii,
  ModalDesignConfig,
  ModalElementNode,
  ModalScreenId,
  ShadowConfig,
  ViewportBreakpoint,
} from '../design/types';

interface InspectorPanelProps {
  design: ModalDesignConfig;
  activeScreen: ModalScreenId;
  viewport: ViewportBreakpoint;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onUpdateDesign: (updater: (prev: ModalDesignConfig) => ModalDesignConfig) => void;
  onAddCustomElement: () => void;
  onDeleteElement: (id: string) => void;
}

const FONT_OPTIONS = [
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'DM Sans', value: "'DM Sans', sans-serif" },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
  { label: 'System Sans', value: 'system-ui, -apple-system, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, serif' },
];

const NumField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min = -200, max = 2000, step = 1, unit = 'px', onChange }) => (
  <label className="flex flex-col gap-1">
    <span className="text-[11px] text-slate-400">{label}</span>
    <div className="flex items-center rounded border border-slate-800 bg-slate-950 px-2 py-1 focus-within:border-blue-500">
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-transparent font-mono text-xs text-slate-100 outline-none tabular-nums"
      />
      {unit && <span className="text-[10px] text-slate-500 ml-1">{unit}</span>}
    </div>
  </label>
);

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => {
  const safeHex = value.startsWith('#') && (value.length === 7 || value.length === 4) ? value : '#181E2B';
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <div className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950 px-1.5 py-1 focus-within:border-blue-500">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent font-mono text-xs text-slate-100 outline-none"
        />
      </div>
    </label>
  );
};

const EdgesEditor: React.FC<{
  title: string;
  value: BoxEdges;
  onChange: (next: BoxEdges) => void;
}> = ({ title, value, onChange }) => (
  <div className="space-y-1.5">
    <div className="text-[11px] font-medium text-slate-300">{title}</div>
    <div className="grid grid-cols-4 gap-1.5">
      <NumField label="Top" value={value.top} min={-40} max={200} onChange={(v) => onChange({ ...value, top: v })} />
      <NumField label="Right" value={value.right} min={-40} max={200} onChange={(v) => onChange({ ...value, right: v })} />
      <NumField label="Bottom" value={value.bottom} min={-40} max={200} onChange={(v) => onChange({ ...value, bottom: v })} />
      <NumField label="Left" value={value.left} min={-40} max={200} onChange={(v) => onChange({ ...value, left: v })} />
    </div>
  </div>
);

const RadiiEditor: React.FC<{
  value: CornerRadii;
  onChange: (next: CornerRadii) => void;
}> = ({ value, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-medium text-slate-300">Border Radius</span>
      <button
        type="button"
        onClick={() => onChange({ tl: value.tl, tr: value.tl, br: value.tl, bl: value.tl })}
        className="text-[10px] text-blue-400 hover:text-blue-300"
      >
        Sync all
      </button>
    </div>
    <div className="grid grid-cols-4 gap-1.5">
      <NumField label="TL" value={value.tl} min={0} max={200} onChange={(v) => onChange({ ...value, tl: v })} />
      <NumField label="TR" value={value.tr} min={0} max={200} onChange={(v) => onChange({ ...value, tr: v })} />
      <NumField label="BR" value={value.br} min={0} max={200} onChange={(v) => onChange({ ...value, br: v })} />
      <NumField label="BL" value={value.bl} min={0} max={200} onChange={(v) => onChange({ ...value, bl: v })} />
    </div>
  </div>
);

const BackgroundEditor: React.FC<{
  value: BackgroundConfig;
  onChange: (next: BackgroundConfig) => void;
}> = ({ value, onChange }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-medium text-slate-300">Background</span>
      <select
        value={value.mode}
        onChange={(e) => onChange({ ...value, mode: e.target.value as BackgroundConfig['mode'] })}
        className="rounded border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-200 outline-none"
      >
        <option value="solid">Solid</option>
        <option value="linear-gradient">Linear Gradient</option>
        <option value="radial-gradient">Radial Gradient</option>
      </select>
    </div>
    {value.mode === 'solid' ? (
      <ColorField
        label="Color"
        value={value.solidColor}
        onChange={(v) => onChange({ ...value, solidColor: v })}
      />
    ) : (
      <div className="grid grid-cols-2 gap-2">
        <ColorField
          label="From"
          value={value.gradientFrom}
          onChange={(v) => onChange({ ...value, gradientFrom: v })}
        />
        <ColorField
          label="To"
          value={value.gradientTo}
          onChange={(v) => onChange({ ...value, gradientTo: v })}
        />
        {value.mode === 'linear-gradient' && (
          <NumField
            label="Angle"
            value={value.gradientAngle}
            min={0}
            max={360}
            unit="deg"
            onChange={(v) => onChange({ ...value, gradientAngle: v })}
          />
        )}
      </div>
    )}
  </div>
);

const BorderEditor: React.FC<{
  value: BorderConfig;
  onChange: (next: BorderConfig) => void;
}> = ({ value, onChange }) => (
  <div className="space-y-1.5">
    <span className="text-[11px] font-medium text-slate-300">Border</span>
    <div className="grid grid-cols-3 gap-1.5">
      <NumField label="Width" value={value.width} min={0} max={24} onChange={(v) => onChange({ ...value, width: v })} />
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-slate-400">Style</span>
        <select
          value={value.style}
          onChange={(e) => onChange({ ...value, style: e.target.value as BorderConfig['style'] })}
          className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-xs text-slate-100 outline-none"
        >
          <option value="solid">solid</option>
          <option value="dashed">dashed</option>
          <option value="dotted">dotted</option>
          <option value="none">none</option>
        </select>
      </label>
      <ColorField label="Color" value={value.color} onChange={(v) => onChange({ ...value, color: v })} />
    </div>
  </div>
);

const ShadowEditor: React.FC<{
  value: ShadowConfig;
  onChange: (next: ShadowConfig) => void;
}> = ({ value, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-medium text-slate-300">Shadow</span>
      <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
        <input
          type="checkbox"
          checked={value.inset}
          onChange={(e) => onChange({ ...value, inset: e.target.checked })}
        />
        Inset
      </label>
    </div>
    <div className="grid grid-cols-4 gap-1.5">
      <NumField label="X" value={value.x} min={-100} max={100} onChange={(v) => onChange({ ...value, x: v })} />
      <NumField label="Y" value={value.y} min={-100} max={100} onChange={(v) => onChange({ ...value, y: v })} />
      <NumField label="Blur" value={value.blur} min={0} max={200} onChange={(v) => onChange({ ...value, blur: v })} />
      <NumField label="Spread" value={value.spread} min={-50} max={100} onChange={(v) => onChange({ ...value, spread: v })} />
    </div>
    <ColorField label="Shadow Color (rgba/hex)" value={value.color} onChange={(v) => onChange({ ...value, color: v })} />
  </div>
);

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  design,
  activeScreen,
  viewport,
  selectedElementId,
  onSelectElement,
  onUpdateDesign,
  onAddCustomElement,
  onDeleteElement,
}) => {
  const [tab, setTab] = useState<'selection' | 'container' | 'responsive' | 'layers'>('selection');

  const screenElements = design.elements
    .filter((e) => e.screen === activeScreen)
    .sort((a, b) => a.order - b.order);

  const selectedEl = screenElements.find((e) => e.id === selectedElementId) || null;

  const updateEl = (id: string, patch: Partial<ModalElementNode>) => {
    onUpdateDesign((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      elements: prev.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const shiftOrder = (id: string, dir: -1 | 1) => {
    const idx = screenElements.findIndex((e) => e.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= screenElements.length) return;
    const current = screenElements[idx];
    const target = screenElements[swapIdx];
    onUpdateDesign((prev) => ({
      ...prev,
      elements: prev.elements.map((e) => {
        if (e.id === current.id) return { ...e, order: target.order };
        if (e.id === target.id) return { ...e, order: current.order };
        return e;
      }),
    }));
  };

  const effectiveTab = selectedEl && tab === 'selection' ? 'selection' : selectedElementId === 'CONTAINER' ? 'container' : tab;

  return (
    <aside className="flex h-full w-full flex-col bg-[#10141D] border-l border-slate-800/80 text-slate-200 select-none">
      {/* Inspector Mode Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800/80 bg-[#0D1017] p-1 gap-1 shrink-0">
        {[
          { id: 'selection', label: 'Element' },
          { id: 'container', label: 'Modal' },
          { id: 'responsive', label: 'Sizes' },
          { id: 'layers', label: 'Layers' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              effectiveTab === t.id
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {effectiveTab === 'layers' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Layers size={14} />
                {activeScreen} Elements
              </span>
              <button
                type="button"
                onClick={onAddCustomElement}
                className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-500"
              >
                <Plus size={12} />
                Add Block
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectElement('CONTAINER');
                setTab('container');
              }}
              className={`w-full flex items-center justify-between rounded border px-2.5 py-2 text-left text-xs ${
                selectedElementId === 'CONTAINER'
                  ? 'border-blue-500 bg-blue-500/10 text-white'
                  : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span className="font-medium">Main Modal Container</span>
              <span className="font-mono text-[10px] text-slate-400">
                z:{design.container.zIndex}
              </span>
            </button>

            <div className="space-y-1">
              {screenElements.map((el) => (
                <div
                  key={el.id}
                  onClick={() => {
                    onSelectElement(el.id);
                    setTab('selection');
                  }}
                  className={`flex items-center justify-between rounded border px-2.5 py-1.5 text-xs cursor-pointer ${
                    selectedElementId === el.id
                      ? 'border-blue-500 bg-blue-500/10 text-white'
                      : 'border-slate-800/70 bg-slate-950/40 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="truncate font-medium">{el.label}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {el.kind} · {el.positionMode}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => shiftOrder(el.id, -1)}
                      className="p-1 text-slate-400 hover:text-white"
                      title="Move up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftOrder(el.id, 1)}
                      className="p-1 text-slate-400 hover:text-white"
                      title="Move down"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateEl(el.id, { visible: !el.visible })}
                      className="p-1 text-slate-400 hover:text-white"
                      title={el.visible ? 'Hide' : 'Show'}
                    >
                      {el.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                    </button>
                    {el.kind === 'customBanner' && (
                      <button
                        type="button"
                        onClick={() => onDeleteElement(el.id)}
                        className="p-1 text-red-400 hover:text-red-300"
                        title="Delete block"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {effectiveTab === 'selection' && !selectedEl && (
          <div className="rounded border border-slate-800 bg-slate-950/60 p-4 text-center space-y-2">
            <div className="text-xs font-medium text-slate-200">No element selected</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Click any element inside the modal canvas on the left (title, search input, wallet card, logo, QR frame, button) to inspect and edit its exact CSS properties.
            </p>
            <div className="pt-1 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setTab('layers')}
                className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
              >
                Browse Layers
              </button>
              <button
                type="button"
                onClick={() => setTab('container')}
                className="rounded bg-blue-600 px-2.5 py-1 text-[11px] text-white hover:bg-blue-500"
              >
                Edit Modal Box
              </button>
            </div>
          </div>
        )}

        {effectiveTab === 'selection' && selectedEl && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <div className="text-xs font-semibold text-white">{selectedEl.label}</div>
                <div className="font-mono text-[10px] text-slate-400">
                  #{selectedEl.id} · {selectedEl.kind}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateEl(selectedEl.id, { visible: !selectedEl.visible })}
                  className="rounded border border-slate-800 p-1.5 text-slate-300 hover:bg-slate-800"
                  title="Toggle visibility"
                >
                  {selectedEl.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button
                  type="button"
                  onClick={() => shiftOrder(selectedEl.id, -1)}
                  className="rounded border border-slate-800 p-1.5 text-slate-300 hover:bg-slate-800"
                  title="Move up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => shiftOrder(selectedEl.id, 1)}
                  className="rounded border border-slate-800 p-1.5 text-slate-300 hover:bg-slate-800"
                  title="Move down"
                >
                  <ArrowDown size={13} />
                </button>
              </div>
            </div>

            {/* Content / Copy if applicable */}
            {selectedEl.textContent !== undefined && (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Text Content</span>
                <input
                  type="text"
                  value={selectedEl.textContent}
                  onChange={(e) => updateEl(selectedEl.id, { textContent: e.target.value })}
                  className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
            )}

            {selectedEl.placeholder !== undefined && (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Input Placeholder</span>
                <input
                  type="text"
                  value={selectedEl.placeholder}
                  onChange={(e) => updateEl(selectedEl.id, { placeholder: e.target.value })}
                  className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
              </label>
            )}

            {/* Positioning & Dimensions */}
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-300">Layout & Positioning</span>
                <select
                  value={selectedEl.positionMode}
                  onChange={(e) =>
                    updateEl(selectedEl.id, {
                      positionMode: e.target.value as 'flow' | 'absolute',
                    })
                  }
                  className="rounded border border-slate-800 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-200 outline-none"
                >
                  <option value="flow">Flow (Reorderable)</option>
                  <option value="absolute">Absolute (X / Y)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400">Width (CSS)</span>
                  <input
                    type="text"
                    value={selectedEl.width}
                    onChange={(e) => updateEl(selectedEl.id, { width: e.target.value })}
                    className="rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-white outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400">Height (CSS)</span>
                  <input
                    type="text"
                    value={selectedEl.height}
                    onChange={(e) => updateEl(selectedEl.id, { height: e.target.value })}
                    className="rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-white outline-none"
                  />
                </label>
                <NumField
                  label={selectedEl.positionMode === 'absolute' ? 'Left (X)' : 'Offset X'}
                  value={selectedEl.x}
                  min={-400}
                  max={600}
                  onChange={(v) => updateEl(selectedEl.id, { x: v })}
                />
                <NumField
                  label={selectedEl.positionMode === 'absolute' ? 'Top (Y)' : 'Offset Y'}
                  value={selectedEl.y}
                  min={-400}
                  max={800}
                  onChange={(v) => updateEl(selectedEl.id, { y: v })}
                />
                <NumField
                  label="Z-Index"
                  value={selectedEl.zIndex}
                  min={0}
                  max={9999}
                  unit=""
                  onChange={(v) => updateEl(selectedEl.id, { zIndex: v })}
                />
                <NumField
                  label="Opacity"
                  value={selectedEl.opacity}
                  min={0}
                  max={1}
                  step={0.05}
                  unit=""
                  onChange={(v) => updateEl(selectedEl.id, { opacity: v })}
                />
              </div>
            </div>

            {/* Specialized icon / grid / QR / spinner settings */}
            {(selectedEl.kind === 'walletLogo' ||
              selectedEl.kind === 'closeButton' ||
              selectedEl.kind === 'backButton' ||
              selectedEl.kind === 'searchInput') && (
              <div className="space-y-2 border-t border-slate-800/70 pt-3">
                <span className="text-[11px] font-medium text-slate-300">Icon & Image Controls</span>
                <div className="grid grid-cols-2 gap-2">
                  <NumField
                    label="Icon Size"
                    value={selectedEl.iconSize ?? 24}
                    min={8}
                    max={96}
                    onChange={(v) => updateEl(selectedEl.id, { iconSize: v })}
                  />
                  {selectedEl.kind === 'walletLogo' && (
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-slate-400">Image Fit</span>
                      <select
                        value={selectedEl.imageFit || 'contain'}
                        onChange={(e) =>
                          updateEl(selectedEl.id, {
                            imageFit: e.target.value as 'contain' | 'cover' | 'fill',
                          })
                        }
                        className="rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-white outline-none"
                      >
                        <option value="contain">contain</option>
                        <option value="cover">cover</option>
                        <option value="fill">fill</option>
                      </select>
                    </label>
                  )}
                </div>
              </div>
            )}

            {(selectedEl.kind === 'walletList' || selectedEl.kind === 'networkGrid' || selectedEl.kind === 'actionRow') && (
              <div className="space-y-2 border-t border-slate-800/70 pt-3">
                <span className="text-[11px] font-medium text-slate-300">Grid Layout</span>
                <div className="grid grid-cols-2 gap-2">
                  {selectedEl.kind !== 'actionRow' && (
                    <NumField
                      label="Columns"
                      value={selectedEl.columns ?? 1}
                      min={1}
                      max={4}
                      unit=""
                      onChange={(v) => updateEl(selectedEl.id, { columns: Math.max(1, v) })}
                    />
                  )}
                  <NumField
                    label="Grid Gap"
                    value={selectedEl.gap ?? 8}
                    min={0}
                    max={40}
                    onChange={(v) => updateEl(selectedEl.id, { gap: v })}
                  />
                </div>
              </div>
            )}

            {selectedEl.kind === 'qrFrame' && (
              <div className="space-y-2 border-t border-slate-800/70 pt-3">
                <span className="text-[11px] font-medium text-slate-300">QR Rendering</span>
                <div className="grid grid-cols-2 gap-2">
                  <NumField
                    label="QR Size"
                    value={design.qrStyle.size}
                    min={120}
                    max={360}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        qrStyle: { ...prev.qrStyle, size: v },
                      }))
                    }
                  />
                  <NumField
                    label="Quiet Zone"
                    value={design.qrStyle.quietZone}
                    min={0}
                    max={6}
                    unit=""
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        qrStyle: { ...prev.qrStyle, quietZone: v },
                      }))
                    }
                  />
                  <ColorField
                    label="QR Modules"
                    value={design.qrStyle.fgColor}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        qrStyle: { ...prev.qrStyle, fgColor: v },
                      }))
                    }
                  />
                  <ColorField
                    label="QR Canvas"
                    value={design.qrStyle.bgColor}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        qrStyle: { ...prev.qrStyle, bgColor: v },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {selectedEl.kind === 'spinner' && (
              <div className="space-y-2 border-t border-slate-800/70 pt-3">
                <span className="text-[11px] font-medium text-slate-300">Loading Animation</span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-slate-400">Style</span>
                    <select
                      value={design.loadingAnimation.style}
                      onChange={(e) =>
                        onUpdateDesign((prev) => ({
                          ...prev,
                          loadingAnimation: {
                            ...prev.loadingAnimation,
                            style: e.target.value as ModalDesignConfig['loadingAnimation']['style'],
                          },
                        }))
                      }
                      className="rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-white outline-none"
                    >
                      <option value="ring">Ring</option>
                      <option value="dual-ring">Dual Ring</option>
                      <option value="dots">Dots</option>
                      <option value="pulse-square">Rotating Square</option>
                    </select>
                  </label>
                  <NumField
                    label="Speed"
                    value={design.loadingAnimation.speedMs}
                    min={200}
                    max={3000}
                    step={50}
                    unit="ms"
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        loadingAnimation: { ...prev.loadingAnimation, speedMs: v },
                      }))
                    }
                  />
                  <NumField
                    label="Size"
                    value={design.loadingAnimation.size}
                    min={16}
                    max={96}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        loadingAnimation: { ...prev.loadingAnimation, size: v },
                      }))
                    }
                  />
                  <NumField
                    label="Thickness"
                    value={design.loadingAnimation.thickness}
                    min={1}
                    max={12}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        loadingAnimation: { ...prev.loadingAnimation, thickness: v },
                      }))
                    }
                  />
                  <ColorField
                    label="Accent Color"
                    value={design.loadingAnimation.color}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        loadingAnimation: { ...prev.loadingAnimation, color: v },
                      }))
                    }
                  />
                  <ColorField
                    label="Track Color"
                    value={design.loadingAnimation.trackColor}
                    onChange={(v) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        loadingAnimation: { ...prev.loadingAnimation, trackColor: v },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Typography */}
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              <span className="text-[11px] font-medium text-slate-300">Typography</span>
              <select
                value={selectedEl.typography.fontFamily}
                onChange={(e) =>
                  updateEl(selectedEl.id, {
                    typography: { ...selectedEl.typography, fontFamily: e.target.value },
                  })
                }
                className="w-full rounded border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-white outline-none"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-1.5">
                <NumField
                  label="Size"
                  value={selectedEl.typography.fontSize}
                  min={9}
                  max={64}
                  onChange={(v) =>
                    updateEl(selectedEl.id, {
                      typography: { ...selectedEl.typography, fontSize: v },
                    })
                  }
                />
                <NumField
                  label="Weight"
                  value={selectedEl.typography.fontWeight}
                  min={100}
                  max={900}
                  step={100}
                  unit=""
                  onChange={(v) =>
                    updateEl(selectedEl.id, {
                      typography: { ...selectedEl.typography, fontWeight: v },
                    })
                  }
                />
                <NumField
                  label="Tracking"
                  value={selectedEl.typography.letterSpacing}
                  min={-3}
                  max={10}
                  step={0.1}
                  onChange={(v) =>
                    updateEl(selectedEl.id, {
                      typography: { ...selectedEl.typography, letterSpacing: v },
                    })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <ColorField
                  label="Text Color"
                  value={selectedEl.typography.color}
                  onChange={(v) =>
                    updateEl(selectedEl.id, {
                      typography: { ...selectedEl.typography, color: v },
                    })
                  }
                />
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400">Align</span>
                  <select
                    value={selectedEl.typography.textAlign}
                    onChange={(e) =>
                      updateEl(selectedEl.id, {
                        typography: {
                          ...selectedEl.typography,
                          textAlign: e.target.value as 'left' | 'center' | 'right',
                        },
                      })
                    }
                    className="rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-white outline-none"
                  >
                    <option value="left">left</option>
                    <option value="center">center</option>
                    <option value="right">right</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Spacing */}
            <div className="space-y-3 border-t border-slate-800/70 pt-3">
              <EdgesEditor
                title="Padding"
                value={selectedEl.padding}
                onChange={(next) => updateEl(selectedEl.id, { padding: next })}
              />
              <EdgesEditor
                title="Margin"
                value={selectedEl.margin}
                onChange={(next) => updateEl(selectedEl.id, { margin: next })}
              />
            </div>

            {/* Surface & Hover */}
            <div className="space-y-3 border-t border-slate-800/70 pt-3">
              <BackgroundEditor
                value={selectedEl.background}
                onChange={(next) => updateEl(selectedEl.id, { background: next })}
              />
              {selectedEl.kind === 'walletCard' && (
                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Hover Background"
                    value={selectedEl.hoverBgColor || '#202839'}
                    onChange={(v) => updateEl(selectedEl.id, { hoverBgColor: v })}
                  />
                  <ColorField
                    label="Hover Border"
                    value={selectedEl.hoverBorderColor || '#3B82F6'}
                    onChange={(v) => updateEl(selectedEl.id, { hoverBorderColor: v })}
                  />
                </div>
              )}
              <BorderEditor
                value={selectedEl.border}
                onChange={(next) => updateEl(selectedEl.id, { border: next })}
              />
              <RadiiEditor
                value={selectedEl.radius}
                onChange={(next) => updateEl(selectedEl.id, { radius: next })}
              />
              <ShadowEditor
                value={selectedEl.shadow}
                onChange={(next) => updateEl(selectedEl.id, { shadow: next })}
              />
            </div>

            {/* Raw Custom CSS */}
            <div className="space-y-1.5 border-t border-slate-800/70 pt-3">
              <span className="text-[11px] font-medium text-slate-300">Custom CSS Properties</span>
              <textarea
                rows={3}
                value={selectedEl.customCss || ''}
                onChange={(e) => updateEl(selectedEl.id, { customCss: e.target.value })}
                placeholder="backdrop-filter: blur(8px); text-transform: uppercase;"
                className="w-full rounded border border-slate-800 bg-slate-950 p-2 font-mono text-[11px] text-slate-200 outline-none focus:border-blue-500"
              />
            </div>
          </div>
        )}

        {effectiveTab === 'container' && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-white border-b border-slate-800 pb-2">
              Main Modal Container
            </div>

            <div className="grid grid-cols-2 gap-2">
              <NumField
                label="Width"
                value={design.container.width}
                min={260}
                max={900}
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    container: { ...prev.container, width: v },
                  }))
                }
              />
              <NumField
                label="Max Height"
                value={design.container.maxHeight}
                min={300}
                max={1000}
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    container: { ...prev.container, maxHeight: v },
                  }))
                }
              />
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">Height (auto or px)</span>
                <input
                  type="text"
                  value={design.container.height}
                  onChange={(e) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      container: { ...prev.container, height: e.target.value },
                    }))
                  }
                  className="rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-white outline-none"
                />
              </label>
              <NumField
                label="Opacity"
                value={design.container.opacity}
                min={0.1}
                max={1}
                step={0.05}
                unit=""
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    container: { ...prev.container, opacity: v },
                  }))
                }
              />
              <NumField
                label="Modal Z-Index"
                value={design.container.zIndex}
                min={1}
                max={999999}
                unit=""
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    container: { ...prev.container, zIndex: v },
                  }))
                }
              />
              <NumField
                label="Backdrop Z-Index"
                value={design.container.backdropZIndex}
                min={1}
                max={999998}
                unit=""
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    container: { ...prev.container, backdropZIndex: v },
                  }))
                }
              />
            </div>

            <EdgesEditor
              title="Container Padding"
              value={design.container.padding}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, padding: next },
                }))
              }
            />
            <EdgesEditor
              title="Container Margin"
              value={design.container.margin}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, margin: next },
                }))
              }
            />

            <BackgroundEditor
              value={design.container.background}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, background: next },
                }))
              }
            />

            <BorderEditor
              value={design.container.border}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, border: next },
                }))
              }
            />

            <RadiiEditor
              value={design.container.radius}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, radius: next },
                }))
              }
            />

            <ShadowEditor
              value={design.container.shadow}
              onChange={(next) =>
                onUpdateDesign((prev) => ({
                  ...prev,
                  container: { ...prev.container, shadow: next },
                }))
              }
            />

            {/* Backdrop & Animation */}
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              <span className="text-[11px] font-medium text-slate-300">Overlay Backdrop & Entrance</span>
              <div className="grid grid-cols-2 gap-2">
                <ColorField
                  label="Backdrop Color"
                  value={design.container.backdropColor}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      container: { ...prev.container, backdropColor: v },
                    }))
                  }
                />
                <NumField
                  label="Backdrop Blur"
                  value={design.container.backdropBlur}
                  min={0}
                  max={40}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      container: { ...prev.container, backdropBlur: v },
                    }))
                  }
                />
                <NumField
                  label="Backdrop Opacity"
                  value={design.container.backdropOpacity}
                  min={0}
                  max={1}
                  step={0.05}
                  unit=""
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      container: { ...prev.container, backdropOpacity: v },
                    }))
                  }
                />
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400">Animation</span>
                  <select
                    value={design.container.animation.preset}
                    onChange={(e) =>
                      onUpdateDesign((prev) => ({
                        ...prev,
                        container: {
                          ...prev.container,
                          animation: {
                            ...prev.container.animation,
                            preset: e.target.value as AnimationPreset,
                          },
                        },
                      }))
                    }
                    className="rounded border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-white outline-none"
                  >
                    <option value="scale">Scale In</option>
                    <option value="fade">Fade In</option>
                    <option value="slide-up">Slide Up</option>
                    <option value="slide-down">Slide Down</option>
                    <option value="none">None</option>
                  </select>
                </label>
                <NumField
                  label="Duration"
                  value={design.container.animation.durationMs}
                  min={0}
                  max={1200}
                  step={10}
                  unit="ms"
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      container: {
                        ...prev.container,
                        animation: { ...prev.container.animation, durationMs: v },
                      },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        )}

        {effectiveTab === 'responsive' && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-white border-b border-slate-800 pb-2 flex items-center justify-between">
              <span>Responsive Breakpoints</span>
              <span className="font-mono text-[10px] text-blue-400">Active: {viewport}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <NumField
                label="Tablet Max Width"
                value={design.breakpoints.tabletMaxWidth}
                min={600}
                max={1200}
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    breakpoints: { ...prev.breakpoints, tabletMaxWidth: v },
                  }))
                }
              />
              <NumField
                label="Mobile Max Width"
                value={design.breakpoints.mobileMaxWidth}
                min={320}
                max={700}
                onChange={(v) =>
                  onUpdateDesign((prev) => ({
                    ...prev,
                    breakpoints: { ...prev.breakpoints, mobileMaxWidth: v },
                  }))
                }
              />
            </div>

            {/* Tablet Overrides */}
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <Tablet size={13} />
                Tablet Overrides
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumField
                  label="Modal Width"
                  value={design.breakpoints.tablet.containerWidth ?? design.container.width}
                  min={280}
                  max={720}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        tablet: { ...prev.breakpoints.tablet, containerWidth: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="Font Scale"
                  value={design.breakpoints.tablet.fontScale ?? 1}
                  min={0.7}
                  max={1.3}
                  step={0.02}
                  unit="x"
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        tablet: { ...prev.breakpoints.tablet, fontScale: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="Wallet Columns"
                  value={design.breakpoints.tablet.walletColumns ?? 1}
                  min={1}
                  max={3}
                  unit=""
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        tablet: { ...prev.breakpoints.tablet, walletColumns: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="QR Size"
                  value={design.breakpoints.tablet.qrSize ?? design.qrStyle.size}
                  min={120}
                  max={300}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        tablet: { ...prev.breakpoints.tablet, qrSize: v },
                      },
                    }))
                  }
                />
              </div>
            </div>

            {/* Mobile Overrides */}
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <Smartphone size={13} />
                Mobile Overrides
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumField
                  label="Modal Width"
                  value={design.breakpoints.mobile.containerWidth ?? 346}
                  min={260}
                  max={440}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        mobile: { ...prev.breakpoints.mobile, containerWidth: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="Font Scale"
                  value={design.breakpoints.mobile.fontScale ?? 0.94}
                  min={0.7}
                  max={1.2}
                  step={0.02}
                  unit="x"
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        mobile: { ...prev.breakpoints.mobile, fontScale: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="Wallet Columns"
                  value={design.breakpoints.mobile.walletColumns ?? 1}
                  min={1}
                  max={2}
                  unit=""
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        mobile: { ...prev.breakpoints.mobile, walletColumns: v },
                      },
                    }))
                  }
                />
                <NumField
                  label="QR Size"
                  value={design.breakpoints.mobile.qrSize ?? 196}
                  min={120}
                  max={260}
                  onChange={(v) =>
                    onUpdateDesign((prev) => ({
                      ...prev,
                      breakpoints: {
                        ...prev.breakpoints,
                        mobile: { ...prev.breakpoints.mobile, qrSize: v },
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2.5 text-[11px] text-slate-400 flex items-start gap-2">
              <Monitor size={14} className="shrink-0 mt-0.5 text-slate-500" />
              <span>
                These exact breakpoints compile into `@media (max-width: ...)` rules in your exported CSS and IIFE bundle.
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
