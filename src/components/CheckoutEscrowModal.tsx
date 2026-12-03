import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  ExternalLink,
  Globe2,
  Loader2,
  Lock,
  Minus,
  Plus,
  QrCode,
  ShieldAlert,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import type {
  EscrowOrder,
  EscrowServerConfig,
  Product,
  Seller,
  WalletState,
} from '../types';
import {
  formatLatamPrice,
  getLatamCurrency,
  LATAM_CURRENCIES,
  type LatamCountryCode,
} from '../lib/latamCurrency';
import {
  explorerAddressUrl,
  explorerTxUrl,
  sendAnchorInitializeEscrow,
  sendSolToEscrowVault,
  shortAddress,
} from '../lib/solana';
import { ResilientImage } from './ResilientImage';

interface CheckoutEscrowModalProps {
  isOpen: boolean;
  product: Product | null;
  seller: Seller | null;
  initialVariant: string;
  initialQuantity?: number;
  buyerName: string;
  latamCountry: LatamCountryCode;
  onChangeLatamCountry: (code: LatamCountryCode) => void;
  wallet: WalletState;
  escrowConfig: EscrowServerConfig | null;
  onClose: () => void;
  onConnectPhantom: () => Promise<void>;
  onConnectDemoBurner: () => Promise<void>;
  onRequestAirdrop: () => Promise<void>;
  onRefreshBalance: () => Promise<void>;
  onOrderCreatedOrUpdated: (order: EscrowOrder) => void;
  onOrderCompleted?: () => void;
  onGoToOrders: () => void;
}

export function CheckoutEscrowModal({
  isOpen,
  product,
  seller,
  initialVariant,
  initialQuantity = 1,
  buyerName,
  latamCountry,
  onChangeLatamCountry,
  wallet,
  escrowConfig,
  onClose,
  onConnectPhantom,
  onConnectDemoBurner,
  onRequestAirdrop,
  onRefreshBalance,
  onOrderCreatedOrUpdated,
  onOrderCompleted,
  onGoToOrders,
}: CheckoutEscrowModalProps) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [payTab, setPayTab] = useState<'local-latam' | 'solana-direct'>('local-latam');
  const [shippingCountry, setShippingCountry] = useState<LatamCountryCode>(latamCountry);
  const [shippingAddress, setShippingAddress] = useState('Av. Montenegro 1420, La Paz, Bolivia');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<EscrowOrder | null>(null);

  useEffect(() => {
    setQuantity(Math.max(1, initialQuantity));
  }, [initialQuantity, isOpen]);

  useEffect(() => {
    setShippingCountry(latamCountry);
    const cfg = getLatamCurrency(latamCountry);
    setShippingAddress(`Dirección demo · ${cfg.defaultCity}`);
  }, [latamCountry]);

  if (!isOpen || !product) return null;

  const currencyCfg = getLatamCurrency(latamCountry);
  const variant = initialVariant || product.variants[0] || 'Estándar';
  const totalBs = product.priceBs * quantity;
  const totalSol = Number((product.priceSolDemo * quantity).toFixed(4));
  const totalLocalLabel = formatLatamPrice(totalBs, latamCountry);
  const hasEnoughSol =
    wallet.balanceSol !== null && wallet.balanceSol >= totalSol + 0.001;

  const solanaPayUri = escrowConfig
    ? `solana:${escrowConfig.escrowVaultPubkey}?amount=${totalSol}&label=${encodeURIComponent(
        'Comercio Conect LATAM',
      )}&message=${encodeURIComponent(`${product.title} (${variant})`)}`
    : '';

  const localLatamQrPayload = `CONECTCOMERCE-LATAM|COUNTRY=${currencyCfg.code}|METHOD=${currencyCfg.currencyCode}|AMOUNT=${(
    totalBs * currencyCfg.perBsDemo
  ).toFixed(currencyCfg.decimals)}|ESCROW=${escrowConfig?.escrowVaultPubkey || 'DEMO'}`;

  const handleResetAndClose = () => {
    setCompletedOrder(null);
    setErrorMsg(null);
    setStatusMessage(null);
    setQuantity(1);
    onClose();
  };

  const executeOrder = async (mode: 'devnet' | 'simulated', paymentNote?: string) => {
    if (!escrowConfig) {
      setErrorMsg('Configuración de Escrow aún cargando. Intenta de nuevo.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      setStatusMessage('1/3 Creando orden internacional en Comercio Conect…');
      const shipCfg = getLatamCurrency(shippingCountry);
      const createRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          productTitle: product.title,
          productImageUrl: product.imageUrl,
          variant,
          quantity,
          sellerId: product.sellerId,
          sellerName: seller?.name || 'Comercio Demo',
          buyerName,
          buyerPubkey: wallet.publicKey || 'AutoLatamWallet11111111111111111111111111',
          totalBs,
          amountSol: totalSol,
          shippingAddress: `${shippingAddress} (${shipCfg.country})${paymentNote ? ` · ${paymentNote}` : ''}`,
        }),
      });
      const createJson = (await createRes.json()) as {
        order?: EscrowOrder;
        error?: string;
      };
      if (!createRes.ok || !createJson.order) {
        throw new Error(createJson.error || 'No se pudo crear la orden.');
      }

      const createdOrder = createJson.order;
      let signature: string | undefined;
      let anchorEscrowProgramId: string | undefined;
      let anchorEscrowPda: string | undefined;
      let anchorOrderSeed: number | undefined;

      const useAnchorContract = Boolean(
        escrowConfig.escrowProgramVerified && escrowConfig.escrowProgramId,
      );

      if (mode === 'devnet') {
        if (!wallet.publicKey || !wallet.kind) {
          throw new Error('Activa tu Wallet Automática o Phantom para firmar en Devnet.');
        }
        if (useAnchorContract && escrowConfig.escrowProgramId) {
          setStatusMessage(
            wallet.kind === 'phantom'
              ? '2/3 Autoriza initialize_escrow en el Smart Contract Anchor…'
              : '2/3 Creando cuenta PDA Escrow y bloqueando SOL en Devnet…',
          );
          anchorOrderSeed = Date.now();
          const res = await sendAnchorInitializeEscrow({
            walletKind: wallet.kind,
            programIdStr: escrowConfig.escrowProgramId,
            buyerPubkeyStr: wallet.publicKey,
            sellerPubkeyStr: createdOrder.sellerPubkey,
            orderSeed: anchorOrderSeed,
            amountSol: totalSol,
            rpcUrl: escrowConfig.rpcUrl,
          });
          signature = res.signature;
          anchorEscrowProgramId = escrowConfig.escrowProgramId;
          anchorEscrowPda = res.escrowPda;
        } else {
          setStatusMessage(
            wallet.kind === 'phantom'
              ? '2/3 Autoriza la transferencia en tu wallet Phantom…'
              : '2/3 Firmando y enviando SOL a la Bóveda Escrow en Devnet…',
          );
          signature = await sendSolToEscrowVault({
            walletKind: wallet.kind,
            fromPubkeyStr: wallet.publicKey,
            escrowVaultPubkeyStr: escrowConfig.escrowVaultPubkey,
            amountSol: totalSol,
            rpcUrl: escrowConfig.rpcUrl,
          });
        }
      }

      setStatusMessage(
        mode === 'devnet'
          ? '3/3 Verificando transacción confirmada en Solana Devnet…'
          : `3/3 Confirmando ${currencyCfg.localMethodName} (demo) y protegiendo en Escrow…`,
      );

      const depRes = await fetch(`/api/orders/${createdOrder.id}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          signature,
          buyerPubkey: wallet.publicKey || createdOrder.buyerPubkey,
          escrowProgramId: anchorEscrowProgramId,
          escrowPda: anchorEscrowPda,
          orderSeed: anchorOrderSeed,
        }),
      });

      const depJson = (await depRes.json()) as {
        order?: EscrowOrder;
        error?: string;
      };
      if (!depRes.ok || !depJson.order) {
        throw new Error(depJson.error || 'No se pudo confirmar el depósito.');
      }

      onOrderCreatedOrUpdated(depJson.order);
      setCompletedOrder(depJson.order);
      onOrderCompleted?.();
      if (mode === 'devnet') {
        void onRefreshBalance();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
      setStatusMessage(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full sm:max-w-xl bg-[#0D1B22] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#10B981]" />
            <h2 id="checkout-modal-title" className="text-base font-semibold text-white">
              {completedOrder ? 'Compra LATAM Protegida' : 'Checkout LATAM · Escrow Solana'}
            </h2>
          </div>
          <button
            onClick={handleResetAndClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Cerrar checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {completedOrder ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25">
                <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-white">
                    Pedido {completedOrder.id} protegido en custodia
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {completedOrder.onChainVerified
                      ? completedOrder.escrowPda
                        ? `Se bloquearon ${completedOrder.amountSol} SOL dentro de una cuenta PDA del Smart Contract Anchor en Devnet. Solo tú puedes liberar los fondos al confirmar la entrega.`
                        : `Se verificaron ${completedOrder.amountSol} SOL en la Bóveda Escrow de Solana Devnet. El vendedor recibirá el pago recién cuando confirmes la entrega.`
                      : `Pago registrado mediante simulación de rampa local (${currencyCfg.country}) al flujo Escrow. Ahora puedes probar la entrega con foto y liberación en Pedidos.`}
                  </p>
                </div>
              </div>

              {completedOrder.depositSignature && (
                <div className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-2">
                  <div className="text-xs text-zinc-400">
                    {completedOrder.escrowPda
                      ? 'Firma de initialize_escrow (Smart Contract Anchor)'
                      : 'Firma de depósito en Solana Devnet'}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <code className="font-mono text-xs text-zinc-200 truncate">
                      {completedOrder.depositSignature}
                    </code>
                    <a
                      href={explorerTxUrl(completedOrder.depositSignature)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline shrink-0"
                    >
                      Ver en Explorer
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {completedOrder.escrowPda && (
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-400">
                        Cuenta PDA Escrow:{' '}
                        <code className="font-mono text-zinc-200">
                          {shortAddress(completedOrder.escrowPda, 6)}
                        </code>
                      </span>
                      <a
                        href={explorerAddressUrl(completedOrder.escrowPda)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline shrink-0"
                      >
                        Ver PDA
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    handleResetAndClose();
                    onGoToOrders();
                  }}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] font-bold text-sm transition-colors"
                >
                  Seguir pedido y liberar fondos
                </button>
                <button
                  onClick={handleResetAndClose}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-sm font-medium transition-colors"
                >
                  Seguir explorando
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Product + Quantity */}
              <div className="flex items-center gap-4 pb-4 border-b border-white/10">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-900 shrink-0">
                  <ResilientImage
                    src={product.imageUrl}
                    alt={product.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={product.title}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-zinc-400">
                    {seller?.name} · {seller?.city}
                  </div>
                  <div className="text-sm font-semibold text-white truncate">
                    {product.title}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">{variant}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-lg bg-[#071014] border border-white/15 flex items-center justify-center text-white hover:bg-white/10"
                    aria-label="Reducir cantidad"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="w-9 h-9 rounded-lg bg-[#071014] border border-white/15 flex items-center justify-center text-white hover:bg-white/10"
                    aria-label="Aumentar cantidad"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* LATAM Country & Cross-Border Shipping */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Pagar desde (LATAM)
                  </label>
                  <select
                    value={latamCountry}
                    onChange={(e) => onChangeLatamCountry(e.target.value as LatamCountryCode)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white focus:outline-none focus:border-[#10B981]"
                  >
                    {LATAM_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.country} ({c.currencyCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Envío destino LATAM
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              {/* Price Summary in Local LATAM Currency + Referential Solana Settlement */}
              <div className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-zinc-400">
                    Total en tu moneda ({currencyCfg.country})
                  </span>
                  <span className="text-xl font-bold text-white tabular-nums">
                    {totalLocalLabel}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-zinc-400 inline-flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-[#10B981]" />
                    Liquidación universal en Escrow (Devnet)
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#10B981] tabular-nums">
                    {totalSol.toFixed(4)} SOL
                  </span>
                </div>
                <p className="pt-2 border-t border-white/10 text-[11px] text-zinc-400 leading-relaxed">
                  Conversión referencial de demostración (1 SOL ≈ 1,050 Bs · tasa local demo). Solana liquida entre países de LATAM sin esperar bancos ni tarjetas internacionales.
                </p>
              </div>

              {/* Dual Frictionless Payment Tabs */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#071014] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setPayTab('local-latam')}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      payTab === 'local-latam'
                        ? 'bg-[#10B981] text-[#071014]'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    Pago Local LATAM (Sin Cripto)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayTab('solana-direct')}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      payTab === 'solana-direct'
                        ? 'bg-white text-[#071014]'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    Solana Directo / QR Pay
                  </button>
                </div>

                {payTab === 'local-latam' && (
                  <div className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-4">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="p-2.5 rounded-xl bg-white shrink-0">
                        <QRCodeSVG value={localLatamQrPayload} size={112} level="M" />
                      </div>
                      <div className="space-y-1.5 text-center sm:text-left">
                        <div className="text-sm font-bold text-white">
                          {currencyCfg.localMethodName}
                        </div>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {currencyCfg.localMethodHint}. El comprador paga en{' '}
                          <strong className="text-white">{totalLocalLabel}</strong> sin necesidad de saber usar wallets; la rampa convierte el pedido al flujo Escrow para proteger al vendedor en otro país.
                        </p>
                        <div className="text-[11px] text-[#10B981] font-medium">
                          Simulación de rampa fiat → Escrow para demostración
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        void executeOrder(
                          'simulated',
                          `Pago local demo (${currencyCfg.localMethodName})`,
                        )
                      }
                      disabled={submitting}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#071014] font-bold text-sm transition-colors"
                    >
                      {submitting
                        ? 'Procesando pago local…'
                        : `Pagar ${totalLocalLabel} con ${currencyCfg.localMethodName.split('/')[0].trim()}`}
                    </button>
                  </div>
                )}

                {payTab === 'solana-direct' && (
                  <div className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-4">
                    {solanaPayUri && (
                      <div className="flex flex-col sm:flex-row items-center gap-4 pb-3 border-b border-white/10">
                        <div className="p-2.5 rounded-xl bg-white shrink-0">
                          <QRCodeSVG value={solanaPayUri} size={112} level="M" />
                        </div>
                        <div className="space-y-1 text-center sm:text-left">
                          <div className="text-xs font-bold text-white">
                            QR Solana Pay (Devnet)
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            Escanea desde Phantom o Solflare móvil en red Devnet para transferir{' '}
                            <strong className="font-mono text-[#10B981]">
                              {totalSol.toFixed(4)} SOL
                            </strong>{' '}
                            directo a la bóveda Escrow.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-300">
                        {wallet.kind === 'phantom'
                          ? 'Phantom conectada'
                          : wallet.kind === 'demo-burner'
                            ? 'Billetera automática lista'
                            : 'Sin wallet activa'}
                      </span>
                      {wallet.publicKey && (
                        <span className="font-mono text-zinc-400 tabular-nums">
                          {shortAddress(wallet.publicKey, 5)} ·{' '}
                          {wallet.balanceSol !== null
                            ? `${wallet.balanceSol.toFixed(4)} SOL`
                            : '…'}
                        </span>
                      )}
                    </div>

                    {!wallet.publicKey ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          onClick={onConnectPhantom}
                          disabled={wallet.connecting}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0D1B22] border border-white/15 hover:border-white/30 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <Wallet className="w-4 h-4 text-[#AB9FF2]" />
                          Conectar Phantom
                        </button>
                        <button
                          onClick={onConnectDemoBurner}
                          disabled={wallet.connecting}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 hover:bg-[#10B981]/25 text-xs font-semibold text-[#10B981] inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          Activar Wallet Automática
                        </button>
                      </div>
                    ) : !hasEnoughSol ? (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2.5">
                        <div className="flex items-start gap-2 text-xs text-amber-200">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            Tu saldo Devnet es{' '}
                            <strong className="font-mono">
                              {wallet.balanceSol !== null ? wallet.balanceSol.toFixed(4) : '0.0000'} SOL
                            </strong>
                            . Necesitas {totalSol.toFixed(4)} SOL de prueba o puedes usar el Pago Local LATAM arriba.
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={onRequestAirdrop}
                            disabled={wallet.airdropping}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#10B981] text-[#071014] text-xs font-bold hover:bg-[#059669] disabled:opacity-60"
                          >
                            {wallet.airdropping ? 'Solicitando…' : 'Solicitar 1 SOL gratis'}
                          </button>
                          <button
                            onClick={onRefreshBalance}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-medium hover:bg-white/15"
                          >
                            Verificar saldo
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <button
                      onClick={() => void executeOrder('devnet')}
                      disabled={submitting || !wallet.publicKey || !hasEnoughSol}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-45 disabled:cursor-not-allowed text-[#071014] font-bold text-sm transition-colors"
                    >
                      {submitting
                        ? 'Firmando en Solana Devnet…'
                        : escrowConfig?.escrowProgramVerified
                          ? `Bloquear ${totalSol.toFixed(4)} SOL en Smart Contract Anchor`
                          : `Autorizar ${totalSol.toFixed(4)} SOL (${totalLocalLabel}) en Escrow`}
                    </button>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              {statusMessage && (
                <div className="flex items-center gap-2.5 text-xs text-[#10B981] font-medium">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
