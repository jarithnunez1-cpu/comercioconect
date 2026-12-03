import { useState } from 'react';
import { Flag, MapPin, MessageCircle, ShieldCheck, Star, UserCheck, UserPlus, X } from 'lucide-react';
import type { Product, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { shortAddress } from '../lib/solana';
import { ResilientImage } from './ResilientImage';

interface SellerProfileModalProps {
  seller: Seller | null;
  products: Product[];
  latamCountry?: LatamCountryCode;
  isFollowing: boolean;
  onToggleFollow: (sellerId: string) => void;
  onSelectProduct: (product: Product) => void;
  onStartChat?: (sellerId: string) => void;
  onReportSeller?: (seller: Seller, reason: string) => Promise<void>;
  onClose: () => void;
}

export function SellerProfileModal({
  seller,
  products,
  latamCountry = 'BO',
  isFollowing,
  onToggleFollow,
  onSelectProduct,
  onStartChat,
  onReportSeller,
  onClose,
}: SellerProfileModalProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

  if (!seller) return null;

  const sellerProducts = products.filter((p) => p.sellerId === seller.id);
  const displayFollowers = seller.followersCount + (isFollowing ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-profile-title"
    >
      <div className="w-full sm:max-w-2xl bg-[#0D1B22] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        <div className="relative h-36 sm:h-44 w-full bg-[#071014] shrink-0">
          <ResilientImage
            src={seller.coverImageUrl}
            alt={`Portada comercial de ${seller.name}`}
            className="w-full h-full object-cover opacity-55"
            fallbackTitle={seller.name}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B22] via-[#0D1B22]/40 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
            aria-label="Cerrar perfil del vendedor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pb-6 -mt-10 relative overflow-y-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div
                className="w-20 h-20 rounded-2xl border-4 border-[#0D1B22] flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-lg"
                style={{ backgroundColor: seller.avatarColor }}
              >
                {seller.avatarInitials}
              </div>
              <div className="pb-1">
                <h2 id="seller-profile-title" className="text-xl font-bold text-white">
                  {seller.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 mt-0.5">
                  <span>{seller.handle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {seller.city}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{seller.category}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onStartChat && (
                <button
                  onClick={() => onStartChat(seller.id)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#10B981]" />
                  Mensaje
                </button>
              )}
              <button
                onClick={() => onToggleFollow(seller.id)}
                className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isFollowing
                    ? 'bg-white/10 text-white hover:bg-white/15'
                    : 'bg-[#10B981] text-[#071014] hover:bg-[#059669]'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Siguiendo
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Seguir tienda
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">{seller.bio}</p>

          <div className="grid grid-cols-3 gap-4 py-3 border-y border-white/10">
            <div>
              <div className="text-xs text-zinc-400">Seguidores</div>
              <div className="text-lg font-semibold text-white tabular-nums mt-0.5">
                {displayFollowers.toLocaleString('es-BO')}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Pedidos demo</div>
              <div className="text-lg font-semibold text-white tabular-nums mt-0.5">
                {seller.completedSalesDemo}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Calificación</div>
              <div className="text-lg font-semibold text-white tabular-nums mt-0.5 inline-flex items-center gap-1">
                {seller.rating.toFixed(1)}
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5 text-[#10B981]">
              <ShieldCheck className="w-4 h-4" />
              Comercio habilitado para Escrow Devnet
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono">{shortAddress(seller.devnetPubkey, 5)}</span>
              {onReportSeller && (
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-amber-300 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Reportar
                </button>
              )}
            </div>
          </div>

          {reportSent && (
            <div className="p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981]">
              Reporte enviado al panel de moderación.
            </div>
          )}

          {reportOpen && onReportSeller && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!reportReason.trim()) return;
                void onReportSeller(seller, reportReason.trim()).then(() => {
                  setReportReason('');
                  setReportOpen(false);
                  setReportSent(true);
                  setTimeout(() => setReportSent(false), 3000);
                });
              }}
              className="p-3.5 rounded-xl bg-[#071014] border border-white/10 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Motivo del reporte sobre esta tienda…"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0D1B22] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                className="min-h-[36px] px-4 rounded-lg bg-amber-400 text-[#071014] text-xs font-bold shrink-0"
              >
                Enviar
              </button>
            </form>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Catálogo disponible ({sellerProducts.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sellerProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group text-left bg-[#071014] border border-white/10 hover:border-white/25 rounded-xl overflow-hidden transition-colors flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                    <ResilientImage
                      src={product.imageUrl}
                      alt={product.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={product.title}
                    />
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div className="text-sm font-semibold text-white line-clamp-1">
                      {product.title}
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#10B981] tabular-nums">
                        {formatLatamPrice(product.priceBs, latamCountry)}
                      </span>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        ≈ {product.priceSolDemo.toFixed(4)} SOL (ref.)
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
