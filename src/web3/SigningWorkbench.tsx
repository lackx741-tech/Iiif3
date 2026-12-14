import React, { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Network,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Terminal,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { EVM_CHAINS, getChainMeta } from './networks';
import { useWeb3Engine } from './walletEngine';
import type { AddChainDraft } from './types';
import type { Address } from 'viem';

interface SigningWorkbenchProps {
  onOpenCustomModal: (screen?: 'walletSelect' | 'qrCode' | 'networks' | 'account' | 'signRequest' | 'transaction') => void;
}

export const SigningWorkbench: React.FC<SigningWorkbenchProps> = ({ onOpenCustomModal }) => {
  const {
    projectId,
    setProjectId,
    wallets,
    connection,
    rpcLogs,
    clearRpcLogs,
    refreshWallets,
    disconnect,
    personalSign,
    signTypedDataV4,
    sendTransaction,
    switchChain,
    addChain,
    signMessageDraft,
    setSignMessageDraft,
    typedDataDraft,
    setTypedDataDraft,
    txDraft,
    setTxDraft,
    setActiveRpcMethod,
    appKitReady,
  } = useWeb3Engine();

  const [projectInput, setProjectInput] = useState(projectId);
  const [rpcTab, setRpcTab] = useState<'personal_sign' | 'eth_signTypedData_v4' | 'eth_sendTransaction' | 'chains'>('personal_sign');
  const [typedJsonError, setTypedJsonError] = useState<string | null>(null);
  const [customChain, setCustomChain] = useState<AddChainDraft>({
    chainId: 84532,
    chainName: 'Base Sepolia',
    rpcUrl: 'https://sepolia.base.org',
    symbol: 'ETH',
    decimals: 18,
    explorerUrl: 'https://sepolia.basescan.org',
  });

  const activeChainMeta = getChainMeta(connection.chainId);

  return (
    <div className="h-full overflow-y-auto bg-[#0B0E14] p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Session Summary & Engine Configuration Strip */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-[#10141D] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                <Wallet size={15} className="text-blue-400" />
                Active Wallet Session
              </span>
              {connection.status === 'connected' ? (
                <button
                  type="button"
                  onClick={disconnect}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenCustomModal('walletSelect')}
                  className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-500"
                >
                  Open Custom Modal
                </button>
              )}
            </div>

            {connection.address ? (
              <div className="space-y-1.5 font-mono text-xs">
                <div className="text-slate-100 break-all">{connection.address}</div>
                <div className="text-slate-400">
                  {connection.walletName} · {activeChainMeta?.name || `Chain ${connection.chainId}`}
                </div>
                <div className="text-emerald-400 tabular-nums">
                  {connection.balanceFormatted ?? '0.0000'} {connection.balanceSymbol}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                No wallet connected. Click <strong className="text-slate-200">Open Custom Modal</strong> to connect a browser wallet (EIP-6963) or pair via WalletConnect v2 QR.
              </p>
            )}
          </div>

          {/* Discovery & Stack */}
          <div className="rounded-lg border border-slate-800 bg-[#10141D] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Wallet Discovery (EIP-6963 & WC v2)
              </span>
              <button
                type="button"
                onClick={refreshWallets}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
              >
                <RefreshCw size={12} />
                Scan
              </button>
            </div>
            <div className="space-y-1 text-xs text-slate-400">
              <div>
                Detected Browser Providers:{' '}
                <span className="font-mono text-slate-200 tabular-nums">
                  {wallets.filter((w) => w.installed).length}
                </span>
              </div>
              <div>
                Reown AppKit + Wagmi Adapter:{' '}
                <span className="font-mono text-slate-200">
                  {appKitReady ? 'Initialized (Headless)' : 'Fallback Mode'}
                </span>
              </div>
              <div>
                Key Custody:{' '}
                <span className="text-emerald-400">Client-Side Wallet Only</span>
              </div>
            </div>
          </div>

          {/* WalletConnect Cloud Project ID */}
          <div className="rounded-lg border border-slate-800 bg-[#10141D] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
              <KeyRound size={14} className="text-slate-400" />
              Reown / WalletConnect Project ID
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={projectInput}
                onChange={(e) => setProjectInput(e.target.value)}
                placeholder="Enter WalletConnect Project ID"
                className="w-full rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setProjectId(projectInput)}
                className="rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 whitespace-nowrap"
              >
                Apply
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Used by `@walletconnect/ethereum-provider` & Reown `WagmiAdapter` to open real mobile QR relay sessions.
            </p>
          </div>
        </div>

        {/* Main 2-column Signing Console & RPC Log */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: JSON-RPC & EIP-712 Signing Operations */}
          <div className="lg:col-span-7 rounded-lg border border-slate-800 bg-[#10141D] overflow-hidden">
            <div className="flex items-center gap-1 border-b border-slate-800 bg-[#0D1017] p-1.5 overflow-x-auto">
              {[
                { id: 'personal_sign', label: 'personal_sign' },
                { id: 'eth_signTypedData_v4', label: 'eth_signTypedData_v4' },
                { id: 'eth_sendTransaction', label: 'eth_sendTransaction' },
                { id: 'chains', label: 'switch / addChain' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRpcTab(t.id as typeof rpcTab)}
                  className={`rounded px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap ${
                    rpcTab === t.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4">
              {rpcTab === 'personal_sign' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Personal Message Signature (`personal_sign`)
                    </h3>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" />
                      Verified via Viem
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={signMessageDraft}
                    onChange={(e) => setSignMessageDraft(e.target.value)}
                    className="w-full rounded border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 outline-none focus:border-blue-500"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => personalSign(signMessageDraft)}
                      className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Send size={13} />
                      Dispatch personal_sign to Wallet
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRpcMethod('personal_sign');
                        onOpenCustomModal('signRequest');
                      }}
                      className="rounded border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Preview in Custom Modal
                    </button>
                  </div>
                </div>
              )}

              {rpcTab === 'eth_signTypedData_v4' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      EIP-712 Typed Structured Data (`eth_signTypedData_v4`)
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">
                      Domain Chain: {typedDataDraft.domain.chainId}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-slate-400">Domain Name</span>
                      <input
                        type="text"
                        value={typedDataDraft.domain.name}
                        onChange={(e) =>
                          setTypedDataDraft({
                            ...typedDataDraft,
                            domain: { ...typedDataDraft.domain, name: e.target.value },
                          })
                        }
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-slate-400">Verifying Contract</span>
                      <input
                        type="text"
                        value={typedDataDraft.domain.verifyingContract}
                        onChange={(e) =>
                          setTypedDataDraft({
                            ...typedDataDraft,
                            domain: {
                              ...typedDataDraft.domain,
                              verifyingContract: e.target.value as Address,
                            },
                          })
                        }
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-slate-400">Message JSON</span>
                    <textarea
                      rows={5}
                      defaultValue={JSON.stringify(typedDataDraft.message, null, 2)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          setTypedJsonError(null);
                          setTypedDataDraft({ ...typedDataDraft, message: parsed });
                        } catch {
                          setTypedJsonError('Invalid JSON message body');
                        }
                      }}
                      className="w-full rounded border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 outline-none focus:border-blue-500"
                    />
                    {typedJsonError && <span className="text-[11px] text-red-400">{typedJsonError}</span>}
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => signTypedDataV4(typedDataDraft)}
                      className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Send size={13} />
                      Dispatch eth_signTypedData_v4
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRpcMethod('eth_signTypedData_v4');
                        onOpenCustomModal('signRequest');
                      }}
                      className="rounded border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Preview in Custom Modal
                    </button>
                  </div>
                </div>
              )}

              {rpcTab === 'eth_sendTransaction' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white">
                    Client-Side Transaction (`eth_sendTransaction`)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="text-[11px] text-slate-400">Recipient Address (`to`)</span>
                      <input
                        type="text"
                        value={txDraft.to}
                        onChange={(e) => setTxDraft({ ...txDraft, to: e.target.value })}
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-slate-400">Value (ETH / Native)</span>
                      <input
                        type="text"
                        value={txDraft.valueEth}
                        onChange={(e) => setTxDraft({ ...txDraft, valueEth: e.target.value })}
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-slate-400">Calldata (Hex)</span>
                      <input
                        type="text"
                        value={txDraft.dataHex}
                        onChange={(e) => setTxDraft({ ...txDraft, dataHex: e.target.value })}
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => sendTransaction(txDraft)}
                      className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Send size={13} />
                      Request Transaction in Wallet
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCustomModal('transaction')}
                      className="rounded border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Preview in Custom Modal
                    </button>
                  </div>
                </div>
              )}

              {rpcTab === 'chains' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                      <Network size={15} />
                      `wallet_switchEthereumChain`
                    </h3>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {EVM_CHAINS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => switchChain(c.id)}
                          className={`flex items-center justify-between rounded border px-2.5 py-2 text-xs transition-colors ${
                            connection.chainId === c.id
                              ? 'border-blue-500 bg-blue-500/10 text-white'
                              : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate">{c.shortName}</span>
                          <span className="font-mono text-[10px] text-slate-500">{c.id}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4 space-y-3">
                    <h4 className="text-xs font-semibold text-slate-200">
                      `wallet_addEthereumChain` (Add Custom Network)
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={customChain.chainId}
                        onChange={(e) => setCustomChain({ ...customChain, chainId: Number(e.target.value) })}
                        placeholder="Chain ID"
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                      <input
                        type="text"
                        value={customChain.chainName}
                        onChange={(e) => setCustomChain({ ...customChain, chainName: e.target.value })}
                        placeholder="Network Name"
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none"
                      />
                      <input
                        type="text"
                        value={customChain.rpcUrl}
                        onChange={(e) => setCustomChain({ ...customChain, rpcUrl: e.target.value })}
                        placeholder="RPC URL"
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none col-span-2"
                      />
                      <input
                        type="text"
                        value={customChain.symbol}
                        onChange={(e) => setCustomChain({ ...customChain, symbol: e.target.value })}
                        placeholder="Currency Symbol"
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none"
                      />
                      <input
                        type="text"
                        value={customChain.explorerUrl}
                        onChange={(e) => setCustomChain({ ...customChain, explorerUrl: e.target.value })}
                        placeholder="Block Explorer URL"
                        className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => addChain(customChain)}
                      className="inline-flex items-center gap-1.5 rounded bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                    >
                      <Plus size={13} />
                      Add Network in Wallet
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live JSON-RPC & Listener Log */}
          <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#10141D] flex flex-col max-h-[540px]">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                <Terminal size={14} className="text-slate-400" />
                EIP-1193 RPC & Listener Inspector
              </span>
              <button
                type="button"
                onClick={clearRpcLogs}
                className="text-slate-400 hover:text-white"
                title="Clear RPC log"
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {rpcLogs.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No JSON-RPC calls recorded yet. Connect a wallet or dispatch a signing request to inspect live RPC traffic.
                </div>
              ) : (
                rpcLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded border border-slate-800/90 bg-slate-950/70 p-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-100">
                        {log.method}
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[10px]">
                        {log.durationMs !== undefined && (
                          <span className="text-slate-500 tabular-nums">{log.durationMs}ms</span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 ${
                            log.status === 'approved'
                              ? 'text-emerald-400'
                              : log.status === 'pending'
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {log.status === 'approved' && <CheckCircle2 size={11} />}
                          {(log.status === 'error' || log.status === 'rejected') && (
                            <XCircle size={11} />
                          )}
                          {log.status}
                        </span>
                      </div>
                    </div>
                    {log.result !== undefined && (
                      <div className="font-mono text-[11px] text-emerald-300 break-all">
                        {typeof log.result === 'string'
                          ? log.result
                          : JSON.stringify(log.result)}
                      </div>
                    )}
                    {log.verified !== undefined && (
                      <div className="text-[11px] text-blue-400">
                        Viem ecrecover match: {log.verified ? 'VALID' : 'MISMATCH'}
                      </div>
                    )}
                    {log.errorMessage && (
                      <div className="font-mono text-[11px] text-red-400 break-words">
                        {log.errorCode ? `[${log.errorCode}] ` : ''}
                        {log.errorMessage}
                      </div>
                    )}
                    <div className="font-mono text-[10px] text-slate-500">{log.timestamp}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
