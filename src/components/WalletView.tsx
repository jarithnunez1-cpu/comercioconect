import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { EscrowOrder, EscrowServerConfig, WalletState } from '../types';
import { explorerAddressUrl, explorerTxUrl, shortAddress } from '../lib/solana';

interface WalletViewProps {
  wallet: WalletState;
  escrowConfig: EscrowServerConfig | null;
  orders: EscrowOrder[];
  onConnectPhantom: () => Promise<void>;
  onConnectDemoBurner: () => Promise<void>;
  onRequestAirdrop: () => Promise<void>;
  onRefreshBalance: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onGoToOrders: () => void;
}

export function WalletView({
  wallet,
  escrowConfig,
  orders,
  onConnectPhantom,
  onConnectDemoBurner,
  onRequestAirdrop,
  onRefreshBalance,
  onDisconnect,
  onGoToOrders,
}: WalletViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!wallet.publicKey) return;
    try {
      await navigator.clipboard.writeText(wallet.publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const onChainOrders = orders.filter((o) => o.depositSignature || o.releaseSignature);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 pb-24 lg:pb-12">
      <div className="border-b border-white/10 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Wallet Solana · Devnet
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Administra tu dirección en Solana Devnet, solicita SOL de prueba y revisa transacciones verificadas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Wallet Card */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-5">
          {wallet.publicKey ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#10B981]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {wallet.kind === 'phantom'
                      ? 'Phantom conectada (Devnet)'
                      : 'Wallet Demo Devnet conectada'}
                  </span>
                </div>
                <button
                  onClick={() => void onRefreshBalance()}
                  className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-300 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Actualizar
                </button>
              </div>

              <div>
                <div className="text-xs text-zinc-400">Saldo en Solana Devnet</div>
                <div className="font-mono text-3xl sm:text-4xl font-bold text-white tabular-nums mt-1">
                  {wallet.balanceSol !== null ? `${wallet.balanceSol.toFixed(4)} SOL` : 'Consultando…'}
                </div>
                <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                  Equivalente referencial de demostración: ≈ Bs{' '}
                  {wallet.balanceSol !== null
                    ? Math.round(wallet.balanceSol * 1050).toLocaleString('es-BO')
                    : '—'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-zinc-400">Dirección pública</div>
                  <code className="font-mono text-xs text-zinc-200 break-all">
                    {wallet.publicKey}
                  </code>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => void handleCopy()}
                    className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white inline-flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                  <a
                    href={explorerAddressUrl(wallet.publicKey)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white inline-flex items-center gap-1"
                  >
                    Explorer <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  onClick={() => void onRequestAirdrop()}
                  disabled={wallet.airdropping}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#071014] text-sm font-bold transition-colors"
                >
                  {wallet.airdropping
                    ? 'Solicitando 1 SOL en Devnet…'
                    : 'Solicitar 1 SOL de prueba (Airdrop)'}
                </button>
                <button
                  onClick={() => void onDisconnect()}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Desconectar
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">Conecta una wallet Solana Devnet</h2>
                  <p className="text-xs text-zinc-400">
                    Autoriza pagos en SOL de prueba y verifica el ciclo completo de Escrow
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => void onConnectPhantom()}
                  disabled={wallet.connecting}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#071014] border border-white/15 hover:border-white/30 text-sm font-semibold text-white transition-colors"
                >
                  Conectar Phantom
                </button>
                <button
                  onClick={() => void onConnectDemoBurner()}
                  disabled={wallet.connecting}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-sm font-bold transition-colors"
                >
                  Crear Wallet Demo Devnet
                </button>
              </div>
            </div>
          )}

          {wallet.error && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-2">
              <p>{wallet.error}</p>
              <a
                href="https://faucet.solana.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-amber-300 underline"
              >
                Abrir faucet.solana.com <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Right Side: Escrow Vault & On-Chain Activity */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-3">
            <div className="text-xs font-semibold text-[#10B981]">
              Bóveda de Custodia (Solana Devnet Escrow)
            </div>
            {escrowConfig ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-zinc-400">Saldo bóveda respaldo Devnet</span>
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    {escrowConfig.escrowVaultBalanceSol.toFixed(4)} SOL
                  </span>
                </div>
                <a
                  href={explorerAddressUrl(escrowConfig.escrowVaultPubkey)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs text-zinc-300 hover:text-[#10B981] inline-flex items-center gap-1.5"
                >
                  {shortAddress(escrowConfig.escrowVaultPubkey, 8)}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            ) : (
              <div className="text-xs text-zinc-400">Cargando bóveda…</div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Transacciones Devnet recientes</h2>
              <button
                onClick={onGoToOrders}
                className="text-xs font-medium text-[#10B981] hover:underline"
              >
                Ver pedidos
              </button>
            </div>

            {onChainOrders.length === 0 ? (
              <p className="text-xs text-zinc-400 leading-relaxed">
                Aún no ejecutaste transacciones on-chain en esta sesión. Compra un producto con SOL de Devnet para ver aquí las firmas verificables.
              </p>
            ) : (
              <div className="space-y-2.5">
                {onChainOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3 rounded-xl bg-[#071014] border border-white/10 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-white">{order.id}</span>
                      <span className="font-mono text-[#10B981] tabular-nums">
                        {order.amountSol.toFixed(4)} SOL
                      </span>
                    </div>
                    {order.depositSignature && (
                      <a
                        href={explorerTxUrl(order.depositSignature)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between text-zinc-400 hover:text-white"
                      >
                        <span>Depósito: {shortAddress(order.depositSignature, 6)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {order.releaseSignature && (
                      <a
                        href={explorerTxUrl(order.releaseSignature)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between text-[#10B981] hover:underline"
                      >
                        <span>Liberación: {shortAddress(order.releaseSignature, 6)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
