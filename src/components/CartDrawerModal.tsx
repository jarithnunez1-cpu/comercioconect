import { Minus, Plus, ShieldCheck, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import type { CartItem, Product, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface CartDrawerModalProps {
  isOpen: boolean;
  items: CartItem[];
  products: Product[];
  sellers: Seller[];
  latamCountry: LatamCountryCode;
  onClose: () => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onCheckoutItem: (product: Product, variant: string, quantity: number, cartItemId: string) => void;
}

export function CartDrawerModal({
  isOpen,
  items,
  products,
  sellers,
  latamCountry,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckoutItem,
}: CartDrawerModalProps) {
  if (!isOpen) return null;

  const enriched = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      const seller = sellers.find((s) => s.id === item.sellerId);
      if (!product || !seller) return null;
      return { item, product, seller };
    })
    .filter(Boolean) as Array<{ item: CartItem; product: Product; seller: Seller }>;

  const groupedBySeller = enriched.reduce<
    Record<string, { seller: Seller; entries: Array<{ item: CartItem; product: Product }> }>
  >((acc, entry) => {
    if (!acc[entry.seller.id]) {
      acc[entry.seller.id] = { seller: entry.seller, entries: [] };
    }
    acc[entry.seller.id].entries.push({ item: entry.item, product: entry.product });
    return acc;
  }, {});

  const sellerGroups = Object.values(groupedBySeller);
  const grandTotalBs = enriched.reduce(
    (sum, e) => sum + e.product.priceBs * e.item.quantity,
    0,
  );
  const grandTotalSol = enriched.reduce(
    (sum, e) => sum + e.product.priceSolDemo * e.item.quantity,
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div className="w-full max-w-md bg-[#0D1B22] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#10B981]" />
            <div>
              <h2 id="cart-drawer-title" className="text-base font-bold text-white">
                Carrito de compras
              </h2>
              <p className="text-xs text-zinc-400 tabular-nums">
                {enriched.length} {enriched.length === 1 ? 'producto' : 'productos'} ·{' '}
                {sellerGroups.length} {sellerGroups.length === 1 ? 'tienda' : 'tiendas'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5"
            aria-label="Cerrar carrito"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {sellerGroups.length === 0 ? (
            <div className="py-16 text-center space-y-2.5">
              <ShoppingBag className="w-9 h-9 text-zinc-600 mx-auto" />
              <div className="text-sm font-semibold text-white">Tu carrito está vacío</div>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                Agrega productos desde el Feed, Explorar, Shopping o Live Shopping para pagar con protección Escrow.
              </p>
            </div>
          ) : (
            sellerGroups.map(({ seller, entries }) => {
              const groupBs = entries.reduce(
                (sum, e) => sum + e.product.priceBs * e.item.quantity,
                0,
              );
              const groupSol = entries.reduce(
                (sum, e) => sum + e.product.priceSolDemo * e.item.quantity,
                0,
              );

              return (
                <section
                  key={seller.id}
                  className="rounded-xl bg-[#071014] border border-white/10 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Store className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span className="text-xs font-semibold text-white truncate">
                        {seller.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-400 shrink-0">{seller.city}</span>
                  </div>

                  <div className="divide-y divide-white/10">
                    {entries.map(({ item, product }) => (
                      <div key={item.id} className="p-3.5 flex gap-3">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                          <ResilientImage
                            src={product.imageUrl}
                            alt={product.title}
                            className="w-full h-full object-cover"
                            fallbackTitle={product.title}
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {product.title}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {item.variant}
                              </div>
                            </div>
                            <button
                              onClick={() => onRemoveItem(item.id)}
                              className="p-1 text-zinc-500 hover:text-red-300"
                              aria-label={`Quitar ${product.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#0D1B22]">
                              <button
                                onClick={() => onUpdateQuantity(item.id, -1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-300 hover:text-white"
                                aria-label="Disminuir cantidad"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2 text-xs font-mono text-white tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => onUpdateQuantity(item.id, 1)}
                                disabled={item.quantity >= product.stock}
                                className="w-7 h-7 flex items-center justify-center text-zinc-300 hover:text-white disabled:opacity-40"
                                aria-label="Aumentar cantidad"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="text-right">
                              <div className="text-xs font-bold text-white tabular-nums">
                                {formatLatamPrice(product.priceBs * item.quantity, latamCountry)}
                              </div>
                              <div className="font-mono text-[10px] text-[#10B981] tabular-nums">
                                ≈ {(product.priceSolDemo * item.quantity).toFixed(4)} SOL
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() =>
                              onCheckoutItem(product, item.variant, item.quantity, item.id)
                            }
                            className="w-full min-h-[34px] mt-1 px-3 py-1.5 rounded-lg bg-[#10B981]/15 hover:bg-[#10B981]/25 text-[#10B981] text-xs font-semibold transition-colors"
                          >
                            Pagar este pedido con Escrow
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-4 py-2.5 bg-[#0D1B22]/70 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Subtotal tienda</span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatLatamPrice(groupBs, latamCountry)} · {groupSol.toFixed(4)} SOL
                    </span>
                  </div>
                </section>
              );
            })
          )}
        </div>

        {enriched.length > 0 && (
          <div className="p-5 border-t border-white/10 bg-[#071014] space-y-3 shrink-0">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                <ShieldCheck className="w-4 h-4" />
                División automática por tienda con Pago Protegido
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-zinc-300">Total estimado</span>
              <div className="text-right">
                <div className="text-lg font-bold text-white tabular-nums">
                  {formatLatamPrice(grandTotalBs, latamCountry)}
                </div>
                <div className="font-mono text-xs text-[#10B981] tabular-nums">
                  ≈ {grandTotalSol.toFixed(4)} SOL Devnet
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
