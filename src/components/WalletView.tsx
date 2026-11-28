import { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { EscrowOrder, EscrowServerConfig, WalletState } from '../types';
import {
  ANCHOR_ESCROW_RUST_SOURCE,
  ANCHOR_ESCROW_TEST_SOURCE,
} from '../lib/anchorContract';
import { explorerAddressUrl, explorerTxUrl, shortAddress } from '../lib/solana';

interface WalletViewProps {
  wallet: WalletState;
  escrowConfig: EscrowServerConfig | null;
  orders: EscrowOrder[];
  onConnectPhantom: () => Promise<void>;
  onConnectDemoBurner: () => Promise<void>;
  onRequestAirdrop: () => Promise<void>;
  onRefreshBalance: () => Promise<void>;
  onRefreshEscrow: () => Promise<void>;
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
  onRefreshEscrow,
  onDisconnect,
  onGoToOrders,
}: WalletViewProps) {
  const [copied, setCopied] = useState(false);
  const [copiedRust, setCopiedRust] = useState(false);
  const [copiedTest, setCopiedTest] = useState(false);
  const [showRustCode, setShowRustCode] = useState(false);
  const [codeTab, setCodeTab] = useState<'rust' | 'tests'>('rust');
  const [programIdInput, setProgramIdInput] = useState(
    escrowConfig?.escrowProgramId || '',
  );
  const [verifyingProgram, setVerifyingProgram] = useState(false);
  const [programStatus, setProgramStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (escrowConfig?.escrowProgramId) {
      setProgramIdInput(escrowConfig.escrowProgramId);
    }
  }, [escrowConfig?.escrowProgramId]);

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

  const handleCopyRust = async () => {
    try {
      await navigator.clipboard.writeText(ANCHOR_ESCROW_RUST_SOURCE);
      setCopiedRust(true);
      setTimeout(() => setCopiedRust(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyTest = async () => {
    try {
      await navigator.clipboard.writeText(ANCHOR_ESCROW_TEST_SOURCE);
      setCopiedTest(true);
      setTimeout(() => setCopiedTest(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleVerifyProgramId = async (nextId: string) => {
    setVerifyingProgram(true);
    setProgramStatus(null);
    try {
      const res = await fetch('/api/escrow/program-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ programId: nextId }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        verified?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'No se pudo verificar el Program ID.');
      }
      await onRefreshEscrow();
      setProgramStatus({
        type: 'success',
        text:
          json.message ||
          (json.verified
            ? 'Smart Contract Anchor verificado en Solana Devnet.'
            : 'Program ID desconectado.'),
      });
    } catch (err) {
      setProgramStatus({
        type: 'error',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setVerifyingProgram(false);
    }
  };

  const onChainOrders = orders.filter((o) => o.depositSignature || o.releaseSignature);
  const anchorVerified = Boolean(
    escrowConfig?.escrowProgramVerified && escrowConfig?.escrowProgramId,
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 pb-24 lg:pb-12">
      <div className="border-b border-white/10 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Wallet Solana · Devnet
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Administra tu dirección en Solana Devnet, solicita SOL de prueba, conecta tu Smart Contract Anchor y revisa transacciones verificadas.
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
              {anchorVerified
                ? 'Modo activo: Smart Contract Anchor (PDA)'
                : 'Bóveda de Custodia (Escrow Vault MVP)'}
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

      {/* Anchor Smart Contract (Rust) Deployment & Program ID Verifier */}
      <section className="p-6 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-[#10B981]" />
              <h2 className="text-lg font-bold text-white">
                Smart Contract Anchor (Solana Devnet)
              </h2>
            </div>
            <p className="text-xs text-zinc-400 max-w-2xl">
              El contrato Rust está listo en <code className="text-zinc-200">/solana-escrow/programs/comercio_conect_escrow/src/lib.rs</code>. Despliégalo en 2 minutos desde tu navegador sin instalar Rust ni Solana CLI y conecta aquí tu Program ID.
            </p>
          </div>

          <div
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
              anchorVerified
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {anchorVerified
              ? 'Programa Anchor verificado on-chain'
              : 'Pendiente de deploy · Usando bóveda MVP'}
          </div>
        </div>

        {/* 4 clear deployment steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1">
            <div className="font-mono text-[#10B981] font-bold">Paso 1</div>
            <div className="font-semibold text-white">Abre Solana Playground</div>
            <p className="text-zinc-400 leading-relaxed">
              Entra a{' '}
              <a
                href="https://beta.solpg.io"
                target="_blank"
                rel="noreferrer"
                className="text-[#10B981] underline inline-flex items-center gap-0.5"
              >
                beta.solpg.io <ExternalLink className="w-3 h-3" />
              </a>{' '}
              y crea un proyecto nuevo de tipo <strong>Anchor (Rust)</strong>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1">
            <div className="font-mono text-[#10B981] font-bold">Paso 2</div>
            <div className="font-semibold text-white">Pega el código Rust</div>
            <p className="text-zinc-400 leading-relaxed">
              Copia nuestro contrato con el botón de abajo y pégalo en <code className="text-zinc-200">src/lib.rs</code>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1">
            <div className="font-mono text-[#10B981] font-bold">Paso 3</div>
            <div className="font-semibold text-white">Build & Deploy en Devnet</div>
            <p className="text-zinc-400 leading-relaxed">
              En la barra izquierda pide SOL con <code className="text-zinc-200">airdrop</code>, haz clic en <strong>Build</strong> y luego en <strong>Deploy</strong>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1">
            <div className="font-mono text-[#10B981] font-bold">Paso 4</div>
            <div className="font-semibold text-white">Conecta el Program ID</div>
            <p className="text-zinc-400 leading-relaxed">
              Pega abajo el Program ID generado. Comercio Conect lo verificará on-chain y usará cuentas PDA reales.
            </p>
          </div>
        </div>

        {/* Program ID input & verifier */}
        <div className="space-y-3">
          <label
            htmlFor="anchor-program-id-input"
            className="block text-xs font-semibold text-zinc-200"
          >
            Program ID desplegado en Solana Devnet
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="anchor-program-id-input"
              type="text"
              value={programIdInput}
              onChange={(e) => setProgramIdInput(e.target.value)}
              placeholder="Ej: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 font-mono text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
            />
            <button
              type="button"
              onClick={() => void handleVerifyProgramId(programIdInput)}
              disabled={verifyingProgram || !programIdInput.trim()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-[#071014] text-xs font-bold transition-colors whitespace-nowrap"
            >
              {verifyingProgram ? 'Verificando en Devnet…' : 'Verificar en Devnet'}
            </button>
            {anchorVerified && (
              <button
                type="button"
                onClick={() => {
                  setProgramIdInput('');
                  void handleVerifyProgramId('');
                }}
                disabled={verifyingProgram}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 transition-colors whitespace-nowrap"
              >
                Desconectar
              </button>
            )}
          </div>

          {programStatus && (
            <div
              className={`p-3 rounded-xl border text-xs ${
                programStatus.type === 'success'
                  ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                  : 'bg-red-500/10 border-red-500/30 text-red-200'
              }`}
            >
              {programStatus.text}
            </div>
          )}

          {anchorVerified && escrowConfig?.escrowProgramId && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#071014] border border-[#10B981]/30 text-xs">
              <span className="text-zinc-300">
                Todas las compras con Solana Directo crearán una cuenta PDA Escrow con este programa:
              </span>
              <a
                href={explorerAddressUrl(escrowConfig.escrowProgramId)}
                target="_blank"
                rel="noreferrer"
                className="font-mono font-semibold text-[#10B981] hover:underline inline-flex items-center gap-1"
              >
                {shortAddress(escrowConfig.escrowProgramId, 8)}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Copy Rust & Tests + Expandable Viewer */}
        <div className="pt-2 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowRustCode((s) => !s)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-2"
            >
              <Code2 className="w-4 h-4 text-[#10B981]" />
              {showRustCode ? 'Ocultar código fuente' : 'Ver código Rust y Tests'}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyRust()}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#071014] border border-white/15 hover:border-[#10B981] text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                {copiedRust ? (
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedRust ? 'lib.rs copiado' : 'Copiar lib.rs (Rust)'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyTest()}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#071014] border border-white/15 hover:border-[#10B981] text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5"
              >
                {copiedTest ? (
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedTest ? 'Tests copiados' : 'Copiar Tests Anchor'}
              </button>
              <a
                href="https://beta.solpg.io"
                target="_blank"
                rel="noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white text-[#071014] hover:bg-zinc-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                Abrir Solana Playground
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {showRustCode && (
            <div className="space-y-2">
              <div className="inline-flex p-1 rounded-xl bg-[#071014] border border-white/10 gap-1">
                <button
                  type="button"
                  onClick={() => setCodeTab('rust')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    codeTab === 'rust'
                      ? 'bg-[#10B981] text-[#071014]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  programs/.../src/lib.rs
                </button>
                <button
                  type="button"
                  onClick={() => setCodeTab('tests')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    codeTab === 'tests'
                      ? 'bg-[#10B981] text-[#071014]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  tests/anchor.test.ts
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-[#071014] border border-white/10 text-[11px] leading-relaxed font-mono text-zinc-200 overflow-x-auto max-h-80">
                <code>
                  {codeTab === 'rust'
                    ? ANCHOR_ESCROW_RUST_SOURCE
                    : ANCHOR_ESCROW_TEST_SOURCE}
                </code>
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
