import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { WalletState } from '../types';
import { explorerAddressUrl, shortAddress } from '../lib/solana';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletState;
  onConnectPhantom: () => Promise<void>;
  onConnectDemoBurner: () => Promise<void>;
  onRequestAirdrop: () => Promise<void>;
  onRefreshBalance: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function WalletModal({
  isOpen,
  onClose,
  wallet,
  onConnectPhantom,
  onConnectDemoBurner,
  onRequestAirdrop,
  onRefreshBalance,
  onDisconnect,
}: WalletModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!wallet.publicKey) return;
    try {
      await navigator.clipboard.writeText(wallet.publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-[#0D1B22] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 id="wallet-modal-title" className="text-lg font-semibold text-white">
              Wallet Solana · Red Devnet
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Usa SOL de prueba en Devnet para depósitos y liberaciones reales
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Cerrar modal de wallet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {wallet.publicKey ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#10B981] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {wallet.kind === 'phantom'
                      ? 'Phantom conectada (Devnet)'
                      : 'Wallet Demo Devnet activa'}
                  </span>
                  <button
                    onClick={onRefreshBalance}
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Actualizar saldo
                  </button>
                </div>

                <div>
                  <div className="text-xs text-zinc-400">Dirección pública</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <code className="font-mono text-sm text-white break-all">
                      {shortAddress(wallet.publicKey, 8)}
                    </code>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={handleCopy}
                        className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#10B981]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                      <a
                        href={explorerAddressUrl(wallet.publicKey)}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-200 inline-flex items-center gap-1 transition-colors"
                      >
                        Explorer
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-baseline justify-between">
                  <span className="text-xs text-zinc-400">Saldo disponible en Devnet</span>
                  <span className="font-mono text-xl font-semibold text-white tabular-nums">
                    {wallet.balanceSol !== null ? `${wallet.balanceSol.toFixed(4)} SOL` : 'Consultando…'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={onRequestAirdrop}
                  disabled={wallet.airdropping}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#10B981] text-[#071014] font-semibold text-sm hover:bg-[#10d984] disabled:opacity-60 transition-colors"
                >
                  {wallet.airdropping
                    ? 'Solicitando 1 SOL en Devnet…'
                    : 'Solicitar 1 SOL de prueba (Airdrop)'}
                </button>
                <button
                  onClick={onDisconnect}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Desconectar
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                onClick={onConnectPhantom}
                disabled={wallet.connecting}
                className="w-full p-4 rounded-xl bg-[#071014] hover:bg-white/[0.04] border border-white/10 flex items-center justify-between gap-4 text-left transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#AB9FF2]/15 text-[#AB9FF2] flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Conectar Phantom Wallet
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {wallet.phantomAvailable
                        ? 'Extensión detectada · Asegúrate de tenerla en red Devnet'
                        : 'No detectada en este navegador · Haz clic para ver instrucciones'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#10B981] shrink-0">
                  Conectar
                </span>
              </button>

              <button
                onClick={onConnectDemoBurner}
                disabled={wallet.connecting}
                className="w-full p-4 rounded-xl bg-[#071014] hover:bg-white/[0.04] border border-[#10B981]/30 flex items-center justify-between gap-4 text-left transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Wallet Demo en Solana Devnet
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Genera un Keypair real en Devnet para probar sin instalar extensión
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium text-[#10B981] shrink-0">
                  Usar ahora
                </span>
              </button>
            </div>
          )}

          {wallet.error && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-2">
              <p>{wallet.error}</p>
              <a
                href="https://faucet.solana.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-amber-300 underline hover:text-white"
              >
                Abrir faucet.solana.com en nueva pestaña
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <p className="text-xs text-zinc-400 leading-relaxed">
            Nota de transparencia: Esta demo opera exclusivamente en <strong className="text-zinc-200">Solana Devnet</strong> con SOL sin valor monetario real.
          </p>
        </div>
      </div>
    </div>
  );
}
