import { useState } from 'react';
import { ShieldCheck, Store, Truck, X } from 'lucide-react';
import type { Product, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product | null;
  seller: Seller | null;
  relatedProducts: Product[];
  latamCountry?: LatamCountryCode;
  onClose: () => void;
  onOpenSeller: (seller: Seller) => void;
  onSelectProduct: (product: Product) => void;
  onStartCheckout: (product: Product, variant: string) => void;
}

export function ProductDetailModal({
  product,
  seller,
  relatedProducts,
  latamCountry = 'BO',
  onClose,
  onOpenSeller,
  onSelectProduct,
  onStartCheckout,
}: ProductDetailModalProps) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  if (!product) return null;

  const chosenVariant = product.variants[selectedVariantIdx] || product.variants[0] || 'Estándar';
  const otherProducts = relatedProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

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
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Cerrar detalle del producto"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="bg-[#071014] aspect-[4/3] md:aspect-auto md:min-h-[360px]">
              <ResilientImage
                src={product.imageUrl}
                alt={product.title}
                className="w-full h-full object-cover"
                fallbackTitle={product.title}
              />
            </div>

            <div className="p-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                {seller && (
                  <button
                    onClick={() => onOpenSeller(seller)}
                    className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                  >
                    <Store className="w-3.5 h-3.5 text-[#10B981]" />
                    <span className="underline underline-offset-4">{seller.name}</span>
                    <span className="text-zinc-500">· Ver tienda</span>
                  </button>
                )}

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
                    Conversión referencial de demostración para LATAM (1 SOL ≈ 1,050 Bs). No es cotización real de mercado.
                  </p>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">{product.description}</p>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-zinc-400">
                    Opciones disponibles · {product.stock} unidades demo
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
                    <span>{product.shippingNote}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>
                      Pago protegido en custodia Devnet: el vendedor recibe los SOL recién cuando confirmas la entrega.
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onStartCheckout(product, chosenVariant)}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] font-bold text-sm transition-colors"
              >
                Comprar con Escrow Solana
              </button>
            </div>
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
