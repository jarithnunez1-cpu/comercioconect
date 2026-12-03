import { useState } from 'react';
import {
  Bookmark,
  Flag,
  MessageCircle,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react';
import type { Product, ProductReview, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product | null;
  seller: Seller | null;
  relatedProducts: Product[];
  reviews: ProductReview[];
  isSaved: boolean;
  latamCountry?: LatamCountryCode;
  onClose: () => void;
  onOpenSeller: (seller: Seller) => void;
  onSelectProduct: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onAskSeller: (sellerId: string, productTitle: string) => void;
  onReportProduct: (product: Product, reason: string) => Promise<void>;
  onAddToCart: (product: Product, variant: string) => void;
  onStartCheckout: (product: Product, variant: string) => void;
}

export function ProductDetailModal({
  product,
  seller,
  relatedProducts,
  reviews,
  isSaved,
  latamCountry = 'BO',
  onClose,
  onOpenSeller,
  onSelectProduct,
  onToggleSave,
  onAskSeller,
  onReportProduct,
  onAddToCart,
  onStartCheckout,
}: ProductDetailModalProps) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDone, setReportDone] = useState(false);

  if (!product) return null;

  const chosenVariant =
    product.variants[selectedVariantIdx] || product.variants[0] || 'Estándar';
  const otherProducts = relatedProducts
    .filter((p) => p.id !== product.id && p.isActive !== false)
    .slice(0, 4);
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length
      : seller?.rating || 4.9;

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    await onReportProduct(product, reportReason.trim());
    setReportReason('');
    setReportOpen(false);
    setReportDone(true);
    setTimeout(() => setReportDone(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div className="w-full sm:max-w-3xl bg-[#0D1B22] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="text-xs text-zinc-400">
            {product.category} <span aria-hidden="true">·</span> {seller?.city || 'Bolivia'}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onToggleSave(product.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isSaved
                  ? 'bg-[#10B981]/20 text-[#10B981]'
                  : 'bg-white/5 text-zinc-300 hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Guardado' : 'Guardar'}
            </button>
            <button
              onClick={() => setReportOpen((v) => !v)}
              className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-amber-300 hover:bg-white/5 transition-colors"
              aria-label="Reportar producto"
              title="Reportar publicación o producto"
            >
              <Flag className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
              aria-label="Cerrar detalle del producto"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto">
          {reportOpen && (
            <form
              onSubmit={(e) => void handleReportSubmit(e)}
              className="px-6 py-3 bg-[#071014] border-b border-white/10 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Motivo del reporte para moderación (ej. información incompleta)…"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0D1B22] border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                className="min-h-[36px] px-3.5 rounded-lg bg-amber-400 text-[#071014] text-xs font-bold whitespace-nowrap"
              >
                Enviar reporte
              </button>
            </form>
          )}
          {reportDone && (
            <div className="px-6 py-2.5 bg-[#10B981]/15 border-b border-[#10B981]/30 text-xs text-[#10B981]">
              Reporte enviado al Panel Administrativo para revisión.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="bg-[#071014] aspect-[4/3] md:aspect-auto md:min-h-[360px]">
              <ResilientImage
                src={product.imageUrl}
                alt={product.title}
                className="w-full h-full object-cover"
                fallbackTitle={product.title}
              />
            </div>

            <div className="p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  {seller && (
                    <button
                      onClick={() => onOpenSeller(seller)}
                      className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                    >
                      <Store className="w-3.5 h-3.5 text-[#10B981]" />
                      <span className="underline underline-offset-4">{seller.name}</span>
                    </button>
                  )}
                  <span className="text-xs text-zinc-300 inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    {avgRating.toFixed(1)} ({productReviews.length})
                  </span>
                </div>

                <h2 id="product-detail-title" className="text-2xl font-bold text-white leading-tight">
                  {product.title}
                </h2>

                <div className="space-y-1">
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-white tabular-nums">
                      {formatLatamPrice(product.priceBs, latamCountry)}
                    </span>
                    <span className="font-mono text-sm text-[#10B981] tabular-nums">
                      ≈ {product.priceSolDemo.toFixed(4)} SOL (Devnet)
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Conversión referencial de demostración para LATAM (1 SOL ≈ 1,050 Bs).
                  </p>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">{product.description}</p>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-zinc-400 tabular-nums">
                    Opciones disponibles · {product.stock} en stock
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant, idx) => (
                      <button
                        key={variant}
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selectedVariantIdx === idx
                            ? 'bg-white text-[#071014] border-white'
                            : 'bg-[#071014] text-zinc-300 border-white/15 hover:border-white/30'
                        }`}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-zinc-400">
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
                    <span>
                      {product.estimatedDelivery || 'Entrega estimada: 24 a 72 h'} ·{' '}
                      {product.shippingNote}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>
                      Pago Protegido (Escrow) y política de reclamo equilibrado antes de liberar el desembolso.
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => onAddToCart(product, chosenVariant)}
                    disabled={product.stock <= 0}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Agregar al carrito
                  </button>
                  <button
                    onClick={() => onStartCheckout(product, chosenVariant)}
                    disabled={product.stock <= 0}
                    className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[#071014] font-bold text-sm transition-colors whitespace-nowrap"
                  >
                    Comprar con Escrow
                  </button>
                </div>

                {seller && (
                  <button
                    onClick={() => onAskSeller(seller.id, product.title)}
                    className="w-full min-h-[38px] px-4 py-1.5 rounded-xl bg-[#071014] border border-white/10 hover:border-white/25 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#10B981]" />
                    Preguntar al vendedor sobre este producto
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Verified Reviews (§14) */}
          <div className="p-6 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Opiniones y reseñas verificadas ({productReviews.length})
              </div>
              <span className="text-xs text-zinc-400">
                Calificaciones ligadas a compras en Comercio Conect
              </span>
            </div>

            {productReviews.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Aún no hay reseñas para este producto. Sé el primero al completar tu pedido en Escrow.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white">
                        {rev.authorName}{' '}
                        <span className="text-zinc-500 font-normal">{rev.authorHandle}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-400 font-semibold tabular-nums">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{rev.comment}</p>
                    <div className="text-[11px] text-zinc-500">
                      {rev.verifiedPurchase ? 'Compra verificada · ' : ''}
                      {rev.createdAt}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Other Products Discovery Strip */}
          {otherProducts.length > 0 && (
            <div className="p-6 border-t border-white/10 bg-[#071014]/50 space-y-3">
              <div className="text-xs font-semibold text-white">
                Otros productos que te pueden interesar
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {otherProducts.map((other) => (
                  <button
                    key={other.id}
                    onClick={() => {
                      setSelectedVariantIdx(0);
                      onSelectProduct(other);
                    }}
                    className="text-left rounded-xl bg-[#0D1B22] border border-white/10 hover:border-white/25 overflow-hidden transition-colors"
                  >
                    <div className="aspect-[4/3] w-full bg-zinc-900 overflow-hidden">
                      <ResilientImage
                        src={other.imageUrl}
                        alt={other.title}
                        className="w-full h-full object-cover"
                        fallbackTitle={other.title}
                      />
                    </div>
                    <div className="p-2.5 space-y-0.5">
                      <div className="text-xs font-semibold text-white truncate">
                        {other.title}
                      </div>
                      <div className="text-[11px] font-bold text-[#10B981] tabular-nums">
                        {formatLatamPrice(other.priceBs, latamCountry)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
