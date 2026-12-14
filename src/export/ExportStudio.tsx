import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Package } from 'lucide-react';
import type { ModalDesignConfig } from '../design/types';
import {
  downloadBundleZip,
  generateAllBundleFiles,
  type ProductionBundleFiles,
} from './bundleGenerator';

interface ExportStudioProps {
  design: ModalDesignConfig;
}

const FILE_LIST: Array<{ key: keyof ProductionBundleFiles; label: string; desc: string }> = [
  {
    key: 'modalforge-wallet-modal.iife.js',
    label: 'Production JS (IIFE)',
    desc: 'Zero-build browser bundle exposing window.ModalForgeWallet with EIP-6963, EIP-1193, and WalletConnect v2',
  },
  {
    key: 'modalforge-wallet-modal.css',
    label: 'Production CSS',
    desc: 'Exact stylesheet compiled from your container, screens, typography, shadows, animations, and responsive breakpoints',
  },
  {
    key: 'modalforge-wallet-modal.d.ts',
    label: 'TypeScript Declarations',
    desc: 'Full .d.ts type definitions for ModalForgeWallet, EIP-712 payloads, and lifecycle events',
  },
  {
    key: 'modal-design-config.json',
    label: 'Design Config JSON',
    desc: 'Portable design schema JSON — re-import anytime into ModalForge Studio',
  },
  {
    key: 'modalforge-sdk.ts',
    label: 'Reusable SDK (TS)',
    desc: 'Modular TypeScript wrapper importing your design JSON and CSS',
  },
  {
    key: 'index.html',
    label: 'Vanilla HTML Example',
    desc: 'Drop-in integration attaching the exported modal to an existing Connect Wallet button',
  },
];

export const ExportStudio: React.FC<ExportStudioProps> = ({ design }) => {
  const files = useMemo(() => generateAllBundleFiles(design), [design]);
  const [selectedKey, setSelectedKey] = useState<keyof ProductionBundleFiles>(
    'modalforge-wallet-modal.iife.js'
  );
  const [copied, setCopied] = useState(false);

  const activeContent = files[selectedKey];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownloadSingle = (filename: keyof ProductionBundleFiles) => {
    const blob = new Blob([files[filename]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B0E14] p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Export Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Production Export Bundle
            </h2>
            <p className="text-xs text-slate-400">
              Compile your exact visual modal design and client-side signing SDK into production-ready files for any external website.
            </p>
          </div>

          <button
            type="button"
            onClick={() => downloadBundleZip(design)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
          >
            <Package size={15} />
            <span>Download Complete Bundle (.zip)</span>
          </button>
        </div>

        {/* File Picker & Code Inspector */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2">
            {FILE_LIST.map((f) => {
              const active = selectedKey === f.key;
              const sizeKb = (new Blob([files[f.key]]).size / 1024).toFixed(1);
              return (
                <div
                  key={f.key}
                  onClick={() => setSelectedKey(f.key)}
                  className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                    active
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-800 bg-[#10141D] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <FileCode2 size={13} className={active ? 'text-blue-400' : 'text-slate-400'} />
                      {f.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {sizeKb} KB
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400 truncate">
                    {f.key}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 leading-snug">{f.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-lg border border-slate-800 bg-[#10141D] flex flex-col overflow-hidden h-[600px]">
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#0D1017] px-4 py-2.5">
              <span className="font-mono text-xs text-slate-200">{selectedKey}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                >
                  {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(selectedKey)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                >
                  <Download size={12} />
                  <span>Download</span>
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-300">
              {activeContent}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
