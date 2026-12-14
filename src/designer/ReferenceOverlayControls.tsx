import React, { useRef } from 'react';
import { Eye, EyeOff, ImagePlus, Lock, Trash2, Unlock } from 'lucide-react';
import type { ReferenceOverlayConfig } from '../design/types';

interface ReferenceOverlayControlsProps {
  overlay: ReferenceOverlayConfig;
  onChange: (next: ReferenceOverlayConfig) => void;
}

export const ReferenceOverlayControls: React.FC<ReferenceOverlayControlsProps> = ({
  overlay,
  onChange,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...overlay,
          imageDataUrl: reader.result,
          fileName: file.name,
          visible: true,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-800/80 bg-[#0E121A] px-4 py-2 text-xs">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
      >
        <ImagePlus size={13} />
        <span>{overlay.imageDataUrl ? 'Replace Screenshot' : 'Import Reference Screenshot'}</span>
      </button>

      {overlay.imageDataUrl && (
        <>
          <span className="max-w-[140px] truncate font-mono text-[11px] text-slate-400">
            {overlay.fileName}
          </span>

          <div className="flex items-center rounded border border-slate-800 bg-slate-950 p-0.5">
            {(['overlay', 'split', 'side-by-side'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ ...overlay, mode: m, visible: true })}
                className={`rounded px-2 py-0.5 text-[11px] capitalize whitespace-nowrap ${
                  overlay.mode === m ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {overlay.mode === 'overlay' && (
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>Opacity</span>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.05}
                value={overlay.opacity}
                onChange={(e) => onChange({ ...overlay, opacity: Number(e.target.value) })}
                className="w-20 accent-blue-500"
              />
              <span className="font-mono w-8 tabular-nums">{Math.round(overlay.opacity * 100)}%</span>
            </label>
          )}

          {overlay.mode === 'split' && (
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>Compare</span>
              <input
                type="range"
                min={5}
                max={95}
                step={1}
                value={overlay.splitPercent}
                onChange={(e) => onChange({ ...overlay, splitPercent: Number(e.target.value) })}
                className="w-24 accent-blue-500"
              />
              <span className="font-mono w-8 tabular-nums">{overlay.splitPercent}%</span>
            </label>
          )}

          <label className="flex items-center gap-1 text-[11px] text-slate-400">
            <span>Scale</span>
            <input
              type="number"
              min={0.25}
              max={2.5}
              step={0.05}
              value={overlay.scale}
              onChange={(e) => onChange({ ...overlay, scale: Number(e.target.value) })}
              className="w-14 rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
            />
          </label>

          <label className="flex items-center gap-1 text-[11px] text-slate-400">
            <span>X</span>
            <input
              type="number"
              value={overlay.offsetX}
              onChange={(e) => onChange({ ...overlay, offsetX: Number(e.target.value) })}
              className="w-14 rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
            />
          </label>

          <label className="flex items-center gap-1 text-[11px] text-slate-400">
            <span>Y</span>
            <input
              type="number"
              value={overlay.offsetY}
              onChange={(e) => onChange({ ...overlay, offsetY: Number(e.target.value) })}
              className="w-14 rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
            />
          </label>

          <button
            type="button"
            onClick={() => onChange({ ...overlay, visible: !overlay.visible })}
            className="rounded border border-slate-800 p-1 text-slate-300 hover:bg-slate-800"
            title={overlay.visible ? 'Hide reference' : 'Show reference'}
          >
            {overlay.visible ? <Eye size={13} /> : <EyeOff size={13} />}
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...overlay, locked: !overlay.locked })}
            className="rounded border border-slate-800 p-1 text-slate-300 hover:bg-slate-800"
            title={overlay.locked ? 'Unlock reference' : 'Lock pointer passthrough'}
          >
            {overlay.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>

          <button
            type="button"
            onClick={() =>
              onChange({
                ...overlay,
                imageDataUrl: null,
                fileName: null,
                visible: false,
              })
            }
            className="rounded border border-slate-800 p-1 text-red-400 hover:bg-slate-800"
            title="Remove reference screenshot"
          >
            <Trash2 size={13} />
          </button>
        </>
      )}
    </div>
  );
};
