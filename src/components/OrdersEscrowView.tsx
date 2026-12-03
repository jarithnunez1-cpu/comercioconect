import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  Lock,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
  User,
} from 'lucide-react';
import type {
  AuditLogEntry,
  EscrowOrder,
  EscrowServerConfig,
  ProductReview,
  Seller,
  UserRole,
  WalletState,
} from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { DELIVERY_EVIDENCE_PHOTO } from '../data/demoData';
import {
  explorerAddressUrl,
  explorerTxUrl,
  sendAnchorConfirmRelease,
  sendAnchorRefundBuyer,
  sendSolToEscrowVault,
  shortAddress,
} from '../lib/solana';
import { ResilientImage } from './ResilientImage';

interface OrdersEscrowViewProps {
  orders: EscrowOrder[];
  role: UserRole;
  buyerName?: string;
  buyerHandle?: string;
  latamCountry?: LatamCountryCode;
  wallet: WalletState;
  onChangeRole: (role: UserRole) => void;
  escrowConfig: EscrowServerConfig | null;
  onOrderUpdated: (order: EscrowOrder) => void;
  onRefreshOrders: () => Promise<void>;
  onReviewSubmitted?: (reviews: ProductReview[], sellers: Seller[], orderId: string) => void;
  onAuditLogsUpdated?: (logs: AuditLogEntry[]) => void;
  onOpenAdminPanel?: () => void;
}

const STATUS_LABELS: Record<EscrowOrder['status'], string> = {
  CREATED_AWAITING_DEPOSIT: 'Esperando depósito',
  ESCROW_FUNDED: 'Fondos retenidos en Escrow',
  SELLER_ACCEPTED: 'Aceptado por el vendedor',
  DELIVERED_PENDING_CONFIRMATION: 'Entregado · Pendiente de confirmación',
  FUNDS_RELEASED: 'Fondos liberados al vendedor',
  DISPUTED: 'En disputa · Desembolso pausado',
  REFUNDED: 'Reembolsado al comprador',
};

const STEPS = [
  { key: 'CREATED', label: 'Orden' },
  { key: 'ESCROW', label: 'Escrow' },
  { key: 'ACCEPTED', label: 'Aceptado' },
  { key: 'DELIVERED', label: 'Evidencia' },
  { key: 'RELEASED', label: 'Liberado' },
];

function getCompletedStepIndex(status: EscrowOrder['status']): number {
  switch (status) {
    case 'CREATED_AWAITING_DEPOSIT':
      return 0;
    case 'ESCROW_FUNDED':
      return 1;
    case 'SELLER_ACCEPTED':
      return 2;
    case 'DELIVERED_PENDING_CONFIRMATION':
      return 3;
    case 'FUNDS_RELEASED':
      return 4;
    case 'DISPUTED':
      return 3;
    case 'REFUNDED':
      return 1;
  }
}

export function OrdersEscrowView({
  orders,
  role,
  buyerName = 'Comprador Demo',
  buyerHandle = '@comprador',
  latamCountry = 'BO',
  wallet,
  onChangeRole,
  escrowConfig,
  onOrderUpdated,
  onRefreshOrders,
  onReviewSubmitted,
  onAuditLogsUpdated,
  onOpenAdminPanel,
}: OrdersEscrowViewProps) {
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [errorByOrder, setErrorByOrder] = useState<Record<string, string>>({});
  const [gasSellerByOrder, setGasSellerByOrder] = useState<Record<string, string | null>>({});
  const [pdaStateByOrder, setPdaStateByOrder] = useState<
    Record<
      string,
      {
        statusLabel: string;
        balanceSol: number;
        amountSol: number;
        trackingCode: string;
        ownerProgram: string;
      } | null
    >
  >({});
  const [inspectingOrderId, setInspectingOrderId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [evidenceImagesByOrder, setEvidenceImagesByOrder] = useState<Record<string, string>>({});
  const [disputeOpenOrderId, setDisputeOpenOrderId] = useState<string | null>(null);
  const [disputeDrafts, setDisputeDrafts] = useState<Record<string, string>>({});
  const [reviewOpenOrderId, setReviewOpenOrderId] = useState<string | null>(null);
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});

  const handleOpenDispute = async (order: EscrowOrder) => {
    const reason = (disputeDrafts[order.id] || '').trim();
    if (!reason) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: 'Describe el motivo de tu reclamo antes de enviarlo.',
      }));
      return;
    }
    setBusyOrderId(order.id);
    setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
    try {
      const res = await fetch(`/api/orders/${order.id}/dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, openedBy: buyerName }),
      });
      const json = (await res.json()) as {
        order?: EscrowOrder;
        auditLogs?: AuditLogEntry[];
        error?: string;
      };
      if (!res.ok || !json.order) {
        throw new Error(json.error || 'No se pudo abrir el reclamo.');
      }
      onOrderUpdated(json.order);
      if (json.auditLogs) onAuditLogsUpdated?.(json.auditLogs);
      setDisputeOpenOrderId(null);
    } catch (err) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSubmitReview = async (order: EscrowOrder) => {
    const comment = (reviewComments[order.id] || '').trim();
    const rating = reviewRatings[order.id] || 5;
    if (!comment) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: 'Escribe una breve reseña antes de publicar.',
      }));
      return;
    }
    setBusyOrderId(order.id);
    setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
    try {
      const res = await fetch(`/api/products/${order.productId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          authorName: buyerName,
          authorHandle: buyerHandle,
          rating,
          comment,
        }),
      });
      const json = (await res.json()) as {
        reviews?: ProductReview[];
        sellers?: Seller[];
        error?: string;
      };
      if (!res.ok || !json.reviews) {
        throw new Error(json.error || 'No se pudo publicar la calificación.');
      }
      onReviewSubmitted?.(json.reviews, json.sellers || [], order.id);
      onOrderUpdated({ ...order, reviewSubmitted: true });
      setReviewOpenOrderId(null);
    } catch (err) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleInspectPda = async (order: EscrowOrder) => {
    if (!order.escrowPda) return;
    setInspectingOrderId(order.id);
    setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
    try {
      const res = await fetch(`/api/escrow/pda/${order.escrowPda}`);
      const json = (await res.json()) as {
        statusLabel?: string;
        balanceSol?: number;
        amountSol?: number;
        trackingCode?: string;
        ownerProgram?: string;
        error?: string;
      };
      if (!res.ok || !json.statusLabel) {
        throw new Error(json.error || 'No se pudo consultar la cuenta PDA en Devnet.');
      }
      setPdaStateByOrder((prev) => ({
        ...prev,
        [order.id]: {
          statusLabel: json.statusLabel || '',
          balanceSol: json.balanceSol ?? 0,
          amountSol: json.amountSol ?? 0,
          trackingCode: json.trackingCode || '',
          ownerProgram: json.ownerProgram || '',
        },
      }));
    } catch (err) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setInspectingOrderId(null);
    }
  };

  const handleEvidenceFile = (orderId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrorByOrder((prev) => ({
        ...prev,
        [orderId]: 'La foto de evidencia supera 6 MB.',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setEvidenceImagesByOrder((prev) => ({ ...prev, [orderId]: result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const runAction = async (
    orderId: string,
    endpoint: string,
    body?: Record<string, unknown>,
  ) => {
    setBusyOrderId(orderId);
    setErrorByOrder((prev) => ({ ...prev, [orderId]: '' }));
    setGasSellerByOrder((prev) => ({ ...prev, [orderId]: null }));
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = (await res.json()) as {
        order?: EscrowOrder;
        error?: string;
        needsSellerGas?: boolean;
        sellerPubkey?: string;
      };
      if (!res.ok || !json.order) {
        if (json.needsSellerGas && json.sellerPubkey) {
          setGasSellerByOrder((prev) => ({ ...prev, [orderId]: json.sellerPubkey || null }));
        }
        throw new Error(json.error || 'No se pudo actualizar el pedido.');
      }
      onOrderUpdated(json.order);
    } catch (err) {
      setErrorByOrder((prev) => ({
        ...prev,
        [orderId]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSponsorSellerGas = async (order: EscrowOrder, sellerPubkey: string) => {
    if (!wallet.publicKey || !wallet.kind) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: 'Conecta tu wallet en la pestaña Wallet para enviar 0.01 SOL de gas en Devnet.',
      }));
      return;
    }
    setBusyOrderId(order.id);
    setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
    try {
      await sendSolToEscrowVault({
        walletKind: wallet.kind,
        fromPubkeyStr: wallet.publicKey,
        escrowVaultPubkeyStr: sellerPubkey,
        amountSol: 0.01,
        rpcUrl: escrowConfig?.rpcUrl,
      });
      setGasSellerByOrder((prev) => ({ ...prev, [order.id]: null }));
    } catch (err) {
      setErrorByOrder((prev) => ({
        ...prev,
        [order.id]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmRelease = async (order: EscrowOrder) => {
    if (order.escrowProgramId && order.escrowPda) {
      if (!wallet.publicKey || !wallet.kind) {
        setErrorByOrder((prev) => ({
          ...prev,
          [order.id]:
            'Conecta la wallet compradora en la pestaña Wallet para firmar confirm_release en el Smart Contract Anchor.',
        }));
        return;
      }
      setBusyOrderId(order.id);
      setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
      try {
        const sig = await sendAnchorConfirmRelease({
          walletKind: wallet.kind,
          programIdStr: order.escrowProgramId,
          escrowPdaStr: order.escrowPda,
          buyerPubkeyStr: wallet.publicKey,
          sellerPubkeyStr: order.sellerPubkey,
          rpcUrl: escrowConfig?.rpcUrl,
        });
        await runAction(order.id, `/api/orders/${order.id}/confirm-release`, {
          signature: sig,
        });
      } catch (err) {
        setErrorByOrder((prev) => ({
          ...prev,
          [order.id]: err instanceof Error ? err.message : String(err),
        }));
        setBusyOrderId(null);
      }
      return;
    }

    await runAction(order.id, `/api/orders/${order.id}/confirm-release`);
  };

  const handleRefundOrder = async (order: EscrowOrder) => {
    if (order.escrowProgramId && order.escrowPda) {
      if (!wallet.publicKey || !wallet.kind) {
        setErrorByOrder((prev) => ({
          ...prev,
          [order.id]:
            'Conecta la wallet compradora en la pestaña Wallet para firmar refund_buyer en el Smart Contract Anchor.',
        }));
        return;
      }
      setBusyOrderId(order.id);
      setErrorByOrder((prev) => ({ ...prev, [order.id]: '' }));
      try {
        const sig = await sendAnchorRefundBuyer({
          walletKind: wallet.kind,
          programIdStr: order.escrowProgramId,
          escrowPdaStr: order.escrowPda,
          buyerPubkeyStr: wallet.publicKey,
          rpcUrl: escrowConfig?.rpcUrl,
        });
        await runAction(order.id, `/api/orders/${order.id}/refund`, {
          signature: sig,
        });
      } catch (err) {
        setErrorByOrder((prev) => ({
          ...prev,
          [order.id]: err instanceof Error ? err.message : String(err),
        }));
        setBusyOrderId(null);
      }
      return;
    }

    await runAction(order.id, `/api/orders/${order.id}/refund`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 pb-24 lg:pb-12">
      {/* Header & Role Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Pedidos y Custodia (Escrow) en Solana
          </h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            Sigue cada etapa desde la retención de fondos en Devnet hasta la entrega con evidencia y liberación final al comercio.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#0D1B22] border border-white/10"
            role="group"
            aria-label="Cambiar vista de rol para probar el flujo Escrow"
          >
            <button
              onClick={() => onChangeRole('buyer')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                role === 'buyer'
                  ? 'bg-white text-[#0A0B0E]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Vista Comprador
            </button>
            <button
              onClick={() => onChangeRole('seller')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                role === 'seller'
                  ? 'bg-[#10B981] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Vista Vendedor (Demo)
            </button>
          </div>

          <button
            onClick={() => void onRefreshOrders()}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D1B22] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
            aria-label="Actualizar pedidos"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transparent Escrow Architecture Strip */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#0D1B22] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#10B981]">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {escrowConfig?.escrowProgramVerified && escrowConfig.escrowProgramId
                ? 'Smart Contract Anchor Activo en Solana Devnet'
                : 'Bóveda Escrow en Solana Devnet'}
            </span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
            {escrowConfig?.escrowProgramVerified && escrowConfig.escrowProgramId
              ? `Programa on-chain verificado (${shortAddress(escrowConfig.escrowProgramId, 6)}). Los pagos en Solana Directo crean cuentas PDA reales con retención y liberación controlada por el contrato.`
              : 'Custodia protegida en Solana Devnet: los pagos en SOL quedan retenidos en la bóveda Escrow hasta que el comercio registra el despacho y el comprador confirma la entrega.'}
          </p>
        </div>

        {escrowConfig && (
          <div className="flex items-center gap-4 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-white/10">
            <div>
              <div className="text-[11px] text-zinc-400">
                {escrowConfig.escrowProgramVerified && escrowConfig.escrowProgramId
                  ? 'Program ID Anchor'
                  : 'Dirección Bóveda'}
              </div>
              <a
                href={explorerAddressUrl(
                  escrowConfig.escrowProgramVerified && escrowConfig.escrowProgramId
                    ? escrowConfig.escrowProgramId
                    : escrowConfig.escrowVaultPubkey,
                )}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-white hover:text-[#10B981] inline-flex items-center gap-1 mt-0.5"
              >
                {shortAddress(
                  escrowConfig.escrowProgramVerified && escrowConfig.escrowProgramId
                    ? escrowConfig.escrowProgramId
                    : escrowConfig.escrowVaultPubkey,
                  6,
                )}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="pl-4 border-l border-white/10">
              <div className="text-[11px] text-zinc-400">Saldo bóveda MVP</div>
              <div className="font-mono text-sm font-semibold text-[#10B981] tabular-nums mt-0.5">
                {escrowConfig.escrowVaultBalanceSol.toFixed(4)} SOL
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0D1B22] border border-white/10 text-center space-y-2">
          <Lock className="w-8 h-8 text-zinc-500 mx-auto" />
          <div className="text-base font-semibold text-white">Aún no hay pedidos creados</div>
          <p className="text-sm text-zinc-400">
            Compra un producto desde el Feed vertical o la sala En Vivo para probar el depósito y liberación en Solana Devnet.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const activeIdx = getCompletedStepIndex(order.status);
            const isBusy = busyOrderId === order.id;
            const err = errorByOrder[order.id];

            return (
              <article
                key={order.id}
                className="rounded-2xl bg-[#0D1B22] border border-white/10 overflow-hidden"
              >
                {/* Top Summary Row */}
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#071014] shrink-0">
                      <ResilientImage
                        src={order.productImageUrl}
                        alt={order.productTitle}
                        className="w-full h-full object-cover"
                        fallbackTitle={order.productTitle}
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                        <span className="font-mono font-semibold text-white">{order.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.sellerName}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {order.escrowPda
                            ? 'Smart Contract Anchor PDA (Devnet)'
                            : order.onChainVerified
                              ? 'Verificado en Solana Devnet'
                              : 'Registro simulado de demostración'}
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-white truncate">
                        {order.productTitle}
                      </h2>
                      <div className="text-xs text-zinc-400">
                        {order.variant} <span aria-hidden="true">·</span> Cant. {order.quantity}
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 space-y-1">
                    <div className="text-lg font-bold text-white tabular-nums">
                      {formatLatamPrice(order.totalBs, latamCountry)}
                    </div>
                    <div className="font-mono text-xs text-[#10B981] tabular-nums">
                      {order.amountSol.toFixed(4)} SOL (Escrow)
                    </div>
                    <div className="text-xs font-medium text-zinc-300">
                      {STATUS_LABELS[order.status]}
                    </div>
                  </div>
                </div>

                {/* 5-Stage Visual Stepper */}
                <div className="px-5 py-4 bg-[#071014]/60 border-b border-white/10">
                  <div className="grid grid-cols-5 gap-2">
                    {STEPS.map((step, idx) => {
                      const done =
                        order.status !== 'REFUNDED' &&
                        order.status !== 'DISPUTED' &&
                        idx <= activeIdx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              order.status === 'DISPUTED' && idx <= activeIdx
                                ? 'bg-amber-400'
                                : order.status === 'REFUNDED' && idx <= 1
                                  ? 'bg-amber-400'
                                  : done
                                    ? 'bg-[#10B981]'
                                    : 'bg-white/10'
                            }`}
                          />
                          <div
                            className={`text-[11px] font-medium truncate ${
                              done || (order.status === 'DISPUTED' && idx <= activeIdx)
                                ? 'text-white'
                                : 'text-zinc-500'
                            }`}
                          >
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Evidence + On-Chain Signatures + Interactive Role Actions */}
                <div className="p-5 space-y-5">
                  {/* On-chain Tx links */}
                  {(order.escrowPda ||
                    order.depositSignature ||
                    order.acceptSignature ||
                    order.deliverSignature ||
                    order.releaseSignature ||
                    order.refundSignature) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {order.escrowPda && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-[#10B981]/30 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[#10B981]">Cuenta PDA Escrow (Anchor)</div>
                              <code className="font-mono text-zinc-200 block truncate mt-0.5">
                                {shortAddress(order.escrowPda, 10)}
                              </code>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleInspectPda(order)}
                                disabled={inspectingOrderId === order.id}
                                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-200"
                              >
                                {inspectingOrderId === order.id
                                  ? 'Leyendo…'
                                  : 'Leer estado Devnet'}
                              </button>
                              <a
                                href={explorerAddressUrl(order.escrowPda)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#10B981] font-semibold hover:underline"
                              >
                                Ver PDA <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                          {pdaStateByOrder[order.id] && (
                            <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-300 flex flex-wrap gap-x-4 gap-y-1 font-mono">
                              <span>
                                Estado on-chain:{' '}
                                <strong className="text-[#10B981]">
                                  {pdaStateByOrder[order.id]?.statusLabel}
                                </strong>
                              </span>
                              <span>
                                Saldo PDA: {pdaStateByOrder[order.id]?.balanceSol.toFixed(4)} SOL
                              </span>
                              {pdaStateByOrder[order.id]?.trackingCode && (
                                <span>Guía: {pdaStateByOrder[order.id]?.trackingCode}</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      {order.depositSignature && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-white/10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-zinc-400">Depósito a Custodia (Devnet)</div>
                            <code className="font-mono text-zinc-200 block truncate mt-0.5">
                              {shortAddress(order.depositSignature, 10)}
                            </code>
                          </div>
                          <a
                            href={explorerTxUrl(order.depositSignature)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#10B981] font-semibold hover:underline shrink-0"
                          >
                            Explorer <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                      {order.acceptSignature && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-white/10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-zinc-400">Aceptación Vendedor (accept_order)</div>
                            <code className="font-mono text-zinc-200 block truncate mt-0.5">
                              {shortAddress(order.acceptSignature, 10)}
                            </code>
                          </div>
                          <a
                            href={explorerTxUrl(order.acceptSignature)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#10B981] font-semibold hover:underline shrink-0"
                          >
                            Explorer <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                      {order.deliverSignature && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-white/10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-zinc-400">Entrega On-Chain (mark_delivered)</div>
                            <code className="font-mono text-zinc-200 block truncate mt-0.5">
                              {shortAddress(order.deliverSignature, 10)}
                            </code>
                          </div>
                          <a
                            href={explorerTxUrl(order.deliverSignature)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#10B981] font-semibold hover:underline shrink-0"
                          >
                            Explorer <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                      {order.releaseSignature && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-[#10B981]/30 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[#10B981]">Liberación al Vendedor (Devnet)</div>
                            <code className="font-mono text-zinc-200 block truncate mt-0.5">
                              {shortAddress(order.releaseSignature, 10)}
                            </code>
                          </div>
                          <a
                            href={explorerTxUrl(order.releaseSignature)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#10B981] font-semibold hover:underline shrink-0"
                          >
                            Explorer <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                      {order.refundSignature && (
                        <div className="p-3 rounded-xl bg-[#071014] border border-amber-400/30 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-amber-300">Reembolso al Comprador (Devnet)</div>
                            <code className="font-mono text-zinc-200 block truncate mt-0.5">
                              {shortAddress(order.refundSignature, 10)}
                            </code>
                          </div>
                          <a
                            href={explorerTxUrl(order.refundSignature)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-amber-300 font-semibold hover:underline shrink-0"
                          >
                            Explorer <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Delivery Evidence Preview if submitted */}
                  {order.deliveryEvidence && (
                    <div className="p-4 rounded-xl bg-[#071014] border border-white/10 flex flex-col sm:flex-row gap-4 items-start">
                      <div className="w-full sm:w-32 aspect-[4/3] rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                        <ResilientImage
                          src={order.deliveryEvidence.imageUrl}
                          alt="Evidencia de entrega"
                          className="w-full h-full object-cover"
                          fallbackTitle={order.deliveryEvidence.trackingCode}
                        />
                      </div>
                      <div className="space-y-1.5 text-xs">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-[#10B981]" />
                          Evidencia de entrega (demostración)
                        </div>
                        <div className="text-zinc-300">
                          Guía: <span className="font-mono text-white">{order.deliveryEvidence.trackingCode}</span>
                        </div>
                        <p className="text-zinc-400 leading-relaxed">
                          {order.deliveryEvidence.note}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Delivery OTP & Dispute Banner */}
                  {order.deliveryOtp &&
                    order.status !== 'FUNDS_RELEASED' &&
                    order.status !== 'REFUNDED' && (
                      <div className="px-4 py-3 rounded-xl bg-[#071014] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 text-zinc-300">
                          <KeyRound className="w-4 h-4 text-[#10B981]" />
                          Código OTP de entrega segura:
                        </span>
                        <code className="font-mono text-sm font-bold tracking-widest text-[#10B981] tabular-nums">
                          {order.deliveryOtp}
                        </code>
                      </div>
                    )}

                  {order.dispute && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 font-semibold text-amber-200">
                        <span className="inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" />
                          {order.dispute.status === 'OPEN'
                            ? 'Reclamo abierto · Desembolso pausado en revisión'
                            : order.dispute.status === 'RESOLVED_RELEASE'
                              ? 'Disputa resuelta · Liberado al vendedor'
                              : 'Disputa resuelta · Reembolsado al comprador'}
                        </span>
                      </div>
                      <p className="text-zinc-200 leading-relaxed">
                        Motivo: {order.dispute.reason}
                      </p>
                      {order.dispute.resolutionNote && (
                        <p className="text-zinc-300 leading-relaxed pt-1 border-t border-amber-500/20">
                          Resolución: {order.dispute.resolutionNote}
                        </p>
                      )}
                      {order.status === 'DISPUTED' && onOpenAdminPanel && (
                        <button
                          type="button"
                          onClick={onOpenAdminPanel}
                          className="mt-1 text-[#10B981] font-semibold hover:underline"
                        >
                          Revisar y resolver en Panel Administrativo →
                        </button>
                      )}
                    </div>
                  )}

                  {/* Role-specific interactive controls */}
                  {order.status !== 'FUNDS_RELEASED' &&
                    order.status !== 'REFUNDED' &&
                    order.status !== 'DISPUTED' && (
                      <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-zinc-300 font-medium inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#10B981]" />
                            {role === 'seller'
                              ? `Acciones disponibles como Vendedor (${order.sellerName})`
                              : 'Acciones disponibles como Comprador'}
                          </span>
                          <button
                            onClick={() => onChangeRole(role === 'seller' ? 'buyer' : 'seller')}
                            className="text-[#10B981] hover:underline font-medium"
                          >
                            Cambiar a {role === 'seller' ? 'Vista Comprador' : 'Vista Vendedor'}
                          </button>
                        </div>

                      {order.status === 'CREATED_AWAITING_DEPOSIT' && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-zinc-400">
                            Esta orden espera depósito. Puedes completar el flujo en modo demostración para probar la entrega.
                          </p>
                          <button
                            onClick={() =>
                              void runAction(order.id, `/api/orders/${order.id}/deposit`, {
                                mode: 'simulated',
                                buyerPubkey: order.buyerPubkey,
                              })
                            }
                            disabled={isBusy}
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-[#071014] text-xs font-bold transition-colors"
                          >
                            {isBusy ? 'Registrando…' : 'Completar depósito (Modo Demo)'}
                          </button>
                        </div>
                      )}

                      {role === 'seller' && order.status === 'ESCROW_FUNDED' && (
                        <button
                          onClick={() =>
                            void runAction(order.id, `/api/orders/${order.id}/seller-accept`)
                          }
                          disabled={isBusy}
                          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                        >
                          <PackageCheck className="w-4 h-4" />
                          {isBusy ? 'Actualizando…' : 'Aceptar pedido y preparar despacho'}
                        </button>
                      )}

                      {role === 'seller' && order.status === 'SELLER_ACCEPTED' && (
                        <div className="space-y-3 pt-1">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input
                                type="text"
                                placeholder="Código guía (ej. BOL-88412)"
                                value={trackingDrafts[order.id] ?? 'BOL-2026-8841'}
                                onChange={(e) =>
                                  setTrackingDrafts((p) => ({
                                    ...p,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="px-3 py-2 rounded-lg bg-[#071014] border border-white/15 text-xs text-white"
                              />
                              <input
                                type="text"
                                placeholder="Nota de entrega"
                                value={
                                  noteDrafts[order.id] ??
                                  'Entregado en domicilio con foto de paquete sellado.'
                                }
                                onChange={(e) =>
                                  setNoteDrafts((p) => ({
                                    ...p,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="px-3 py-2 rounded-lg bg-[#0A0B0E] border border-white/15 text-xs text-white"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#071014] border border-dashed border-white/25 hover:border-[#10B981] text-xs text-zinc-300 inline-flex items-center gap-2 cursor-pointer">
                                <ImagePlus className="w-4 h-4 text-[#10B981]" />
                                <span>
                                  {evidenceImagesByOrder[order.id]
                                    ? 'Foto adjuntada ✓'
                                    : 'Subir foto real (opcional)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleEvidenceFile(order.id, e)}
                                  className="hidden"
                                />
                              </label>
                              <button
                                onClick={() =>
                                  void runAction(order.id, `/api/orders/${order.id}/deliver`, {
                                    trackingCode:
                                      trackingDrafts[order.id] ?? 'BOL-2026-8841',
                                    note:
                                      noteDrafts[order.id] ??
                                      'Entregado en domicilio con foto de paquete sellado (evidencia demo).',
                                    imageUrl:
                                      evidenceImagesByOrder[order.id] || DELIVERY_EVIDENCE_PHOTO,
                                  })
                                }
                                disabled={isBusy}
                                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-[#0A0B0E] hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                              >
                                <Truck className="w-4 h-4" />
                                {isBusy
                                  ? 'Subiendo evidencia…'
                                  : 'Marcar entregado con foto de evidencia'}
                              </button>
                            </div>
                          </div>
                        )}

                      {role === 'seller' &&
                        order.status === 'DELIVERED_PENDING_CONFIRMATION' && (
                          <p className="text-xs text-zinc-400">
                            Entrega registrada. Cambia a <strong>Vista Comprador</strong> para confirmar recepción y liberar los fondos de Escrow.
                          </p>
                        )}

                      {role !== 'seller' &&
                        (order.status === 'ESCROW_FUNDED' ||
                          order.status === 'SELLER_ACCEPTED') && (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-zinc-400">
                              Tus fondos siguen protegidos en Escrow. Cambia a{' '}
                              <strong className="text-white">Vista Vendedor</strong> para simular la aceptación y entrega.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() =>
                                  setDisputeOpenOrderId((prev) =>
                                    prev === order.id ? null : order.id,
                                  )
                                }
                                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-xs text-amber-200 inline-flex items-center gap-1.5"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Abrir reclamo
                              </button>
                              <button
                                onClick={() => void handleRefundOrder(order)}
                                disabled={isBusy}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-300 inline-flex items-center gap-1.5"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Cancelar y reembolsar
                              </button>
                            </div>
                          </div>
                        )}

                      {role !== 'seller' &&
                        order.status === 'DELIVERED_PENDING_CONFIRMATION' && (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-zinc-300">
                              Revisa la evidencia fotográfica arriba. Al confirmar, se liberan{' '}
                              <strong className="font-mono text-[#14F195]">
                                {order.amountSol.toFixed(4)} SOL
                              </strong>{' '}
                              al comercio.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() =>
                                  setDisputeOpenOrderId((prev) =>
                                    prev === order.id ? null : order.id,
                                  )
                                }
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Reportar problema
                              </button>
                              <button
                                onClick={() => void handleConfirmRelease(order)}
                                disabled={isBusy}
                                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14F195] hover:bg-[#10d984] disabled:opacity-50 text-[#0A0B0E] text-xs font-bold inline-flex items-center gap-2 transition-colors"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                {isBusy
                                  ? 'Ejecutando transacción en Devnet…'
                                  : order.escrowPda
                                    ? 'Confirmar y liberar PDA (Anchor)'
                                    : 'Confirmar entrega y liberar fondos'}
                              </button>
                            </div>
                          </div>
                        )}

                      {disputeOpenOrderId === order.id && (
                        <div className="pt-3 border-t border-white/10 space-y-2.5">
                          <div className="text-xs font-semibold text-amber-200">
                            Abrir reclamo / disputa (pausa la liquidación al vendedor)
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={disputeDrafts[order.id] || ''}
                              onChange={(e) =>
                                setDisputeDrafts((p) => ({ ...p, [order.id]: e.target.value }))
                              }
                              placeholder="Ej. Producto dañado, paquete no recibido o talla incorrecta…"
                              className="flex-1 px-3 py-2 rounded-lg bg-[#071014] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleOpenDispute(order)}
                              className="min-h-[38px] px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#071014] text-xs font-bold shrink-0"
                            >
                              Enviar reclamo
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Verified Purchase Review Section after Release */}
                  {order.status === 'FUNDS_RELEASED' && !order.reviewSubmitted && (
                    <div className="p-4 rounded-xl bg-[#071014] border border-[#10B981]/25 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-zinc-200 font-medium inline-flex items-center gap-1.5">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          Compra verificada completada · Comparte tu calificación con otros compradores
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewOpenOrderId((prev) => (prev === order.id ? null : order.id))
                          }
                          className="text-xs font-semibold text-[#10B981] hover:underline"
                        >
                          {reviewOpenOrderId === order.id ? 'Ocultar' : 'Calificar producto'}
                        </button>
                      </div>

                      {reviewOpenOrderId === order.id && (
                        <div className="space-y-3 pt-2 border-t border-white/10">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-zinc-400 mr-1">Puntuación:</span>
                            {[1, 2, 3, 4, 5].map((num) => {
                              const current = reviewRatings[order.id] || 5;
                              return (
                                <button
                                  key={num}
                                  type="button"
                                  onClick={() =>
                                    setReviewRatings((p) => ({ ...p, [order.id]: num }))
                                  }
                                  className="p-1"
                                  aria-label={`${num} estrellas`}
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      num <= current
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-zinc-600'
                                    }`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={reviewComments[order.id] || ''}
                              onChange={(e) =>
                                setReviewComments((p) => ({ ...p, [order.id]: e.target.value }))
                              }
                              placeholder="Cuéntale a la comunidad cómo llegó tu pedido…"
                              className="flex-1 px-3 py-2 rounded-lg bg-[#0D1B22] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSubmitReview(order)}
                              className="min-h-[38px] px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold shrink-0"
                            >
                              Publicar reseña
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {order.status === 'FUNDS_RELEASED' && order.reviewSubmitted && (
                    <div className="px-4 py-2.5 rounded-xl bg-[#10B981]/10 border border-[#10B981]/20 text-xs text-[#10B981] font-medium">
                      Reseña verificada publicada en la ficha de {order.productTitle}.
                    </div>
                  )}

                  {err && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-200 space-y-2.5">
                      <p>{err}</p>
                      {gasSellerByOrder[order.id] && wallet.publicKey && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleSponsorSellerGas(
                              order,
                              gasSellerByOrder[order.id] as string,
                            )
                          }
                          disabled={isBusy}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#071014] font-bold text-xs transition-colors"
                        >
                          {isBusy
                            ? 'Enviando 0.01 SOL…'
                            : 'Enviar 0.01 SOL de gas al vendedor (Devnet) y reintentar'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Compact Audit Timeline */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-xs font-medium text-zinc-400">Historial del pedido</div>
                    <div className="space-y-1.5">
                      {order.timeline.map((event, i) => (
                        <div
                          key={`${order.id}-tl-${i}`}
                          className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                        >
                          <span className="text-zinc-300">{event.label}</span>
                          <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                            {new Date(event.timestamp).toLocaleTimeString('es-BO', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
