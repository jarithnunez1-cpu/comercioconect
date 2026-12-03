import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  Flag,
  Globe2,
  PackageCheck,
  Plus,
  Radio,
  Settings,
  ShieldCheck,
  Store,
  User,
  UserCheck,
  UserCog,
  Wallet,
} from 'lucide-react';
import type {
  AuditLogEntry,
  EscrowOrder,
  ModerationReport,
  PlatformSettings,
  Product,
  Seller,
  UserAccount,
  UserRole,
  VideoReel,
  WalletState,
} from '../types';
import {
  formatLatamPrice,
  LATAM_CURRENCIES,
  type LatamCountryCode,
} from '../lib/latamCurrency';
import { shortAddress } from '../lib/solana';
import { ResilientImage } from './ResilientImage';

interface ProfileWorkspaceViewProps {
  userAccount: UserAccount | null;
  role: UserRole;
  initialWorkspace?: UserRole;
  latamCountry: LatamCountryCode;
  wallet: WalletState;
  orders: EscrowOrder[];
  products: Product[];
  sellers: Seller[];
  reels: VideoReel[];
  followedSellers: Record<string, boolean>;
  savedProducts: Record<string, boolean>;
  reports: ModerationReport[];
  auditLogs: AuditLogEntry[];
  platformSettings: PlatformSettings;
  onChangeRole: (role: UserRole) => void;
  onChangeLatamCountry: (code: LatamCountryCode) => void;
  onOpenAuthModal: () => void;
  onOpenOrders: () => void;
  onOpenWallet: () => void;
  onOpenChats: () => void;
  onOpenProduct: (product: Product) => void;
  onOpenSeller: (seller: Seller) => void;
  onOpenSellModal: () => void;
  onUpdateProduct: (
    productId: string,
    patch: { priceBs?: number; stock?: number; isActive?: boolean },
  ) => Promise<void>;
  onResolveDispute: (
    orderId: string,
    decision: 'release' | 'refund',
    resolutionNote: string,
  ) => Promise<void>;
  onModerateReport: (
    reportId: string,
    status: 'resolved' | 'dismissed',
    hideContent?: boolean,
  ) => Promise<void>;
  onToggleSuspendSeller: (sellerId: string) => Promise<void>;
  onSavePlatformSettings: (settings: PlatformSettings) => Promise<void>;
}

export function ProfileWorkspaceView({
  userAccount,
  role,
  initialWorkspace,
  latamCountry,
  wallet,
  orders,
  products,
  sellers,
  reels,
  followedSellers,
  savedProducts,
  reports,
  auditLogs,
  platformSettings,
  onChangeRole,
  onChangeLatamCountry,
  onOpenAuthModal,
  onOpenOrders,
  onOpenWallet,
  onOpenChats,
  onOpenProduct,
  onOpenSeller,
  onOpenSellModal,
  onUpdateProduct,
  onResolveDispute,
  onModerateReport,
  onToggleSuspendSeller,
  onSavePlatformSettings,
}: ProfileWorkspaceViewProps) {
  const [workspaceTab, setWorkspaceTab] = useState<UserRole>(initialWorkspace || role);
  const [selectedSellerManageId, setSelectedSellerManageId] = useState<string>(
    sellers[0]?.id || '',
  );
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings>(platformSettings);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleSelectWorkspace = (next: UserRole) => {
    setWorkspaceTab(next);
    onChangeRole(next);
  };

  const followedList = sellers.filter((s) => followedSellers[s.id]);
  const savedList = products.filter((p) => savedProducts[p.id]);
  const activeOrders = orders.filter(
    (o) => o.status !== 'FUNDS_RELEASED' && o.status !== 'REFUNDED',
  );
  const disputedOrders = orders.filter(
    (o) => o.status === 'DISPUTED' || Boolean(o.dispute),
  );
  const openDisputesCount = orders.filter((o) => o.status === 'DISPUTED').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  // Seller dashboard metrics
  const managedSeller =
    sellers.find((s) => s.id === selectedSellerManageId) || sellers[0];
  const sellerProducts = products.filter((p) => p.sellerId === managedSeller?.id);
  const sellerOrders = orders.filter((o) => o.sellerId === managedSeller?.id);
  const sellerProtectedTotalBs = sellerOrders
    .filter(
      (o) =>
        o.status === 'ESCROW_FUNDED' ||
        o.status === 'SELLER_ACCEPTED' ||
        o.status === 'DELIVERED_PENDING_CONFIRMATION',
    )
    .reduce((acc, o) => acc + o.totalBs, 0);
  const sellerReleasedTotalBs = sellerOrders
    .filter((o) => o.status === 'FUNDS_RELEASED')
    .reduce((acc, o) => acc + o.totalBs, 0);
  const lowStockCount = sellerProducts.filter((p) => p.stock <= 5).length;

  const handleSaveCatalogItem = async (product: Product) => {
    setSavingProductId(product.id);
    try {
      const nextPrice =
        priceDrafts[product.id] !== undefined
          ? Number(priceDrafts[product.id])
          : product.priceBs;
      const nextStock =
        stockDrafts[product.id] !== undefined
          ? Number(stockDrafts[product.id])
          : product.stock;
      await onUpdateProduct(product.id, {
        priceBs: Number.isFinite(nextPrice) && nextPrice >= 10 ? nextPrice : product.priceBs,
        stock: Number.isFinite(nextStock) && nextStock >= 0 ? nextStock : product.stock,
      });
      showFeedback(`Actualizado: ${product.title}`);
    } finally {
      setSavingProductId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 pb-24 lg:pb-12">
      {/* Top User Identity + Workspace Role Switcher */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#0D1B22] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] text-lg font-bold flex items-center justify-center shrink-0">
            {userAccount?.avatarInitials || <User className="w-6 h-6" />}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
              {userAccount?.name || 'Cuenta Comercio Conect'}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
              <span>{userAccount?.handle || '@invitado'}</span>
              <span aria-hidden="true">·</span>
              <span>{userAccount?.city || 'La Paz'}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="text-[#10B981] font-semibold hover:underline"
              >
                Cambiar o editar cuenta
              </button>
            </div>
          </div>
        </div>

        {/* Role / Panel Switcher per Section 2 */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#071014] border border-white/10 shrink-0"
          role="tablist"
          aria-label="Cambiar panel de usuario"
        >
          <button
            type="button"
            onClick={() => handleSelectWorkspace('buyer')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              workspaceTab === 'buyer'
                ? 'bg-white text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Mi Perfil (Comprador)
          </button>
          <button
            type="button"
            onClick={() => handleSelectWorkspace('seller')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              workspaceTab === 'seller'
                ? 'bg-[#10B981] text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Panel Vendedor
          </button>
          <button
            type="button"
            onClick={() => handleSelectWorkspace('admin')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              workspaceTab === 'admin'
                ? 'bg-amber-400 text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            Admin
            {(openDisputesCount > 0 || openReportsCount > 0) && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/20">
                {openDisputesCount + openReportsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-xs font-semibold text-[#10B981] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* ================================================================ */}
      {/* BUYER WORKSPACE                                                  */}
      {/* ================================================================ */}
      {workspaceTab === 'buyer' && (
        <div className="space-y-6">
          {/* Quick Shortcuts + LATAM Currency */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={onOpenOrders}
              className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 hover:border-[#10B981]/40 text-left space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  <PackageCheck className="w-4 h-4 text-[#10B981]" />
                  Mis Pedidos y Escrow
                </span>
                <span className="font-mono text-[#10B981] font-bold tabular-nums">
                  {activeOrders.length} activos
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Revisa OTP de entrega, sube evidencias, confirma recepción o abre reclamos.
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenWallet}
              className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 hover:border-[#10B981]/40 text-left space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  <Wallet className="w-4 h-4 text-[#10B981]" />
                  Wallet Solana Devnet
                </span>
                <span className="font-mono text-[#10B981] font-bold tabular-nums">
                  {wallet.balanceSol !== null
                    ? `${wallet.balanceSol.toFixed(3)} SOL`
                    : 'Sin conectar'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {wallet.publicKey
                  ? `Dirección: ${shortAddress(wallet.publicKey, 6)}`
                  : 'Conecta Phantom o genera tu Wallet Demo de prueba en un toque.'}
              </p>
            </button>

            <div className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                <Globe2 className="w-4 h-4 text-[#10B981]" />
                Moneda LATAM preferida
              </div>
              <select
                value={latamCountry}
                onChange={(e) => onChangeLatamCountry(e.target.value as LatamCountryCode)}
                className="w-full px-3 py-2 rounded-xl bg-[#071014] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-[#10B981]"
              >
                {LATAM_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.country} — {c.currencyCode} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Saved Products */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#10B981]" />
                Productos guardados ({savedList.length})
              </h2>
            </div>

            {savedList.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#0D1B22] border border-white/10 text-xs text-zinc-400">
                Guarda productos desde el Feed o Shopping para compararlos y comprarlos después.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedList.map((product) => {
                  const seller = sellers.find((s) => s.id === product.sellerId);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="p-3 rounded-2xl bg-[#0D1B22] border border-white/10 hover:border-white/25 text-left flex items-center gap-3.5 transition-colors"
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#071014] shrink-0">
                        <ResilientImage
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={product.title}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs text-zinc-400 truncate">
                          {seller?.name || 'Comercio'}
                        </div>
                        <div className="text-sm font-semibold text-white truncate">
                          {product.title}
                        </div>
                        <div className="text-xs font-bold text-[#10B981] tabular-nums">
                          {formatLatamPrice(product.priceBs, latamCountry)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Followed Stores */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Store className="w-4 h-4 text-[#10B981]" />
                Tiendas que sigues ({followedList.length})
              </h2>
              <button
                type="button"
                onClick={onOpenChats}
                className="text-xs font-semibold text-[#10B981] hover:underline"
              >
                Ir a Mensajes
              </button>
            </div>

            {followedList.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#0D1B22] border border-white/10 text-xs text-zinc-400">
                Aún no sigues tiendas. Suscríbete desde cualquier video o desde Explorar para ver sus estrenos en tu pestaña Siguiendo.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {followedList.map((seller) => (
                  <button
                    key={seller.id}
                    type="button"
                    onClick={() => onOpenSeller(seller)}
                    className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 hover:border-white/25 text-left flex items-center gap-3 transition-colors"
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: seller.avatarColor }}
                    >
                      {seller.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {seller.name}
                      </div>
                      <div className="text-xs text-zinc-400 truncate">
                        {seller.city} · {seller.category}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================ */}
      {/* SELLER DASHBOARD (Section 15)                                    */}
      {/* ================================================================ */}
      {workspaceTab === 'seller' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0D1B22] border border-white/10">
            <div className="space-y-1">
              <div className="text-xs text-[#10B981] font-semibold">
                Panel del vendedor · Comercio Conect
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={managedSeller?.id || ''}
                  onChange={(e) => setSelectedSellerManageId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#071014] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-[#10B981]"
                  aria-label="Seleccionar tienda para administrar"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
                {managedSeller && (
                  <button
                    type="button"
                    onClick={() => onOpenSeller(managedSeller)}
                    className="text-xs text-zinc-300 hover:text-white underline"
                  >
                    Ver tienda pública
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenOrders}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white inline-flex items-center gap-2"
              >
                <PackageCheck className="w-4 h-4 text-[#10B981]" />
                Preparar pedidos ({sellerOrders.length})
              </button>
              <button
                type="button"
                onClick={onOpenSellModal}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Publicar o Iniciar Live
              </button>
            </div>
          </div>

          {/* Seller KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-1">
              <div className="text-xs text-zinc-400">Liquidado (Escrow)</div>
              <div className="text-xl font-bold text-[#10B981] tabular-nums">
                {formatLatamPrice(sellerReleasedTotalBs, latamCountry)}
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {managedSeller?.completedSalesDemo || 0} ventas históricas
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-1">
              <div className="text-xs text-zinc-400">Fondos protegidos</div>
              <div className="text-xl font-bold text-white tabular-nums">
                {formatLatamPrice(sellerProtectedTotalBs, latamCountry)}
              </div>
              <div className="text-[11px] text-zinc-500">Por liberar tras entrega</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-1">
              <div className="text-xs text-zinc-400">Productos con bajo stock</div>
              <div className="text-xl font-bold text-amber-300 tabular-nums">
                {lowStockCount}
              </div>
              <div className="text-[11px] text-zinc-500">Stock ≤ 5 unidades</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-1">
              <div className="text-xs text-zinc-400">Publicaciones y audiencia</div>
              <div className="text-xl font-bold text-white tabular-nums">
                {reels.filter((r) => r.sellerId === managedSeller?.id).length} videos
              </div>
              <div className="text-[11px] text-zinc-500 tabular-nums">
                {managedSeller?.followersCount || 0} seguidores · {managedSeller?.rating.toFixed(1)}★
              </div>
            </div>
          </div>

          {/* Inline Inventory & Price Manager */}
          <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#10B981]" />
                  Catálogo e inventario en tiempo real
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Los cambios de precio, stock o estado se sincronizan al instante en Feed, Shopping y Live Shopping.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSellModal}
                className="text-xs font-semibold text-[#10B981] hover:underline inline-flex items-center gap-1"
              >
                <Radio className="w-3.5 h-3.5" />
                Abrir sala Live
              </button>
            </div>

            <div className="space-y-3">
              {sellerProducts.map((product) => {
                const isPublished = product.isActive !== false;
                const priceVal = priceDrafts[product.id] ?? String(product.priceBs);
                const stockVal = stockDrafts[product.id] ?? String(product.stock);
                const isSaving = savingProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className="p-4 rounded-xl bg-[#071014] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-900 shrink-0">
                        <ResilientImage
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={product.title}
                        />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-white truncate">
                          {product.title}
                        </div>
                        <div className="text-xs text-zinc-400">
                          {product.category} · {product.variants.join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <span>Bs</span>
                        <input
                          type="number"
                          min={10}
                          value={priceVal}
                          onChange={(e) =>
                            setPriceDrafts((p) => ({ ...p, [product.id]: e.target.value }))
                          }
                          className="w-20 px-2.5 py-1.5 rounded-lg bg-[#0D1B22] border border-white/15 text-xs font-semibold text-white tabular-nums"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <span>Stock</span>
                        <input
                          type="number"
                          min={0}
                          value={stockVal}
                          onChange={(e) =>
                            setStockDrafts((p) => ({ ...p, [product.id]: e.target.value }))
                          }
                          className="w-16 px-2.5 py-1.5 rounded-lg bg-[#0D1B22] border border-white/15 text-xs font-semibold text-white tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateProduct(product.id, { isActive: !isPublished })
                        }
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                          isPublished
                            ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                            : 'bg-white/5 border-white/15 text-zinc-400'
                        }`}
                      >
                        {isPublished ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Publicado
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Pausado
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveCatalogItem(product)}
                        className="min-h-[34px] px-3.5 py-1 rounded-lg bg-white text-[#071014] hover:bg-zinc-200 text-xs font-bold disabled:opacity-50"
                      >
                        {isSaving ? 'Guardando…' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================ */}
      {/* ADMIN WORKSPACE (Section 16)                                     */}
      {/* ================================================================ */}
      {workspaceTab === 'admin' && (
        <div className="space-y-6">
          {/* 1. Disputes Tray */}
          <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Bandeja de Disputas y Reclamos ({openDisputesCount} abiertas)
              </h2>
              <button
                type="button"
                onClick={onOpenOrders}
                className="text-xs font-semibold text-[#10B981] hover:underline"
              >
                Ver todos los pedidos
              </button>
            </div>

            {disputedOrders.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No hay disputas abiertas. Cuando un comprador abra un reclamo en Pedidos, aparecerá aquí con su evidencia para dictaminar liberación o reembolso.
              </p>
            ) : (
              <div className="space-y-3">
                {disputedOrders.map((order) => {
                  const isOpen = order.status === 'DISPUTED';
                  const busy = busyActionId === order.id;
                  return (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl bg-[#071014] border border-white/10 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-mono font-bold text-white">{order.id}</span>
                          <span className="text-zinc-400"> · {order.productTitle}</span>
                        </div>
                        <span
                          className={`font-semibold ${
                            isOpen ? 'text-amber-300' : 'text-[#10B981]'
                          }`}
                        >
                          {isOpen ? 'Pendiente de resolución' : order.dispute?.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300">
                        Motivo ({order.dispute?.openedBy}): {order.dispute?.reason}
                      </p>

                      {isOpen ? (
                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                          <input
                            type="text"
                            value={disputeNotes[order.id] || ''}
                            onChange={(e) =>
                              setDisputeNotes((p) => ({ ...p, [order.id]: e.target.value }))
                            }
                            placeholder="Nota oficial de resolución…"
                            className="w-full px-3 py-2 rounded-lg bg-[#0D1B22] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setBusyActionId(order.id);
                                void onResolveDispute(
                                  order.id,
                                  'release',
                                  disputeNotes[order.id] || 'Evidencia aprobada tras revisión.',
                                ).finally(() => {
                                  setBusyActionId(null);
                                  showFeedback(`Disputa ${order.id} liberada al vendedor.`);
                                });
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#10B981] text-[#071014] text-xs font-bold"
                            >
                              Liberar al vendedor
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setBusyActionId(order.id);
                                void onResolveDispute(
                                  order.id,
                                  'refund',
                                  disputeNotes[order.id] || 'Reembolso aprobado al comprador.',
                                ).finally(() => {
                                  setBusyActionId(null);
                                  showFeedback(`Disputa ${order.id} reembolsada.`);
                                });
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-400 text-[#071014] text-xs font-bold"
                            >
                              Reembolsar al comprador
                            </button>
                          </div>
                        </div>
                      ) : (
                        order.dispute?.resolutionNote && (
                          <p className="text-xs text-zinc-400">
                            Resolución: {order.dispute.resolutionNote}
                          </p>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Moderation & Reports + Sellers Management */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-400" />
                Moderación y reportes ({openReportsCount} pendientes)
              </h2>
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">
                        [{rep.targetType}] {rep.targetTitle}
                      </span>
                      <span
                        className={
                          rep.status === 'open' ? 'text-amber-300 font-semibold' : 'text-zinc-500'
                        }
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-zinc-300">{rep.reason}</p>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Reportado por {rep.reporterHandle} · {rep.createdAt}</span>
                    </div>
                    {rep.status === 'open' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            void onModerateReport(rep.id, 'resolved', true).then(() =>
                              showFeedback('Contenido retirado y reporte resuelto.'),
                            )
                          }
                          className="min-h-[32px] px-3 rounded-lg bg-red-500/20 border border-red-500/35 text-red-200 font-semibold"
                        >
                          Retirar contenido
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onModerateReport(rep.id, 'dismissed', false).then(() =>
                              showFeedback('Reporte desestimado.'),
                            )
                          }
                          className="min-h-[32px] px-3 rounded-lg bg-white/5 text-zinc-300 font-medium"
                        >
                          Desestimar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                Supervisión de vendedores ({sellers.length})
              </h2>
              <div className="space-y-2.5">
                {sellers.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#071014] border border-white/10 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {s.name} {s.suspended && <span className="text-red-400">(Suspendido)</span>}
                      </div>
                      <div className="text-zinc-400">
                        {s.city} · {s.completedSalesDemo} ventas · {s.rating.toFixed(1)}★
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void onToggleSuspendSeller(s.id).then(() =>
                          showFeedback(`Estado de ${s.name} actualizado.`),
                        )
                      }
                      className={`min-h-[34px] px-3 rounded-lg font-semibold shrink-0 border ${
                        s.suspended
                          ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                          : 'bg-white/5 border-white/15 text-zinc-300 hover:text-red-300'
                      }`}
                    >
                      {s.suspended ? 'Habilitar' : 'Suspender'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 3. Platform Settings + Audit Log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#10B981]" />
                Configuración de plataforma y Escrow
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Comisión marketplace (%)</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={15}
                    value={settingsDraft.escrowFeePercent}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        escrowFeePercent: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#071014] border border-white/15 text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Plazo confirmación (horas)</span>
                  <input
                    type="number"
                    min={12}
                    max={240}
                    value={settingsDraft.confirmationWindowHours}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({
                        ...p,
                        confirmationWindowHours: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#071014] border border-white/15 text-white tabular-nums"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.requireDeliveryEvidence}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      requireDeliveryEvidence: e.target.checked,
                    }))
                  }
                  className="accent-[#10B981]"
                />
                Exigir evidencia fotográfica/OTP obligatoria antes de habilitar liberación
              </label>
              <button
                type="button"
                onClick={() =>
                  void onSavePlatformSettings(settingsDraft).then(() =>
                    showFeedback('Configuración guardada en el servidor.'),
                  )
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold"
              >
                Guardar configuración
              </button>
            </section>

            <section className="p-5 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#10B981]" />
                Registro de auditoría ({auditLogs.length})
              </h2>
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-[#071014] border border-white/10 text-xs flex items-baseline justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-white">{log.action}</span>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {log.actor} ({log.role}) · {log.target}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-500 shrink-0 tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString('es-BO', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
