import { useState } from 'react';
import { ArrowLeft, MapPin, Search, ShoppingBag, Star, UserCheck, UserPlus } from 'lucide-react';
import type { Product, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface ExploreViewProps {
  sellers: Seller[];
  products: Product[];
  latamCountry?: LatamCountryCode;
  followedSellers: Record<string, boolean>;
  onToggleFollow: (sellerId: string) => void;
  onOpenSeller: (seller: Seller) => void;
  onOpenProduct: (product: Product) => void;
  onBuyNow: (product: Product, variant: string) => void;
  onBackToFeed?: () => void;
}

const CATEGORIES = ['Todos', 'Textiles', 'Café y Origen', 'Cuero', 'Cerámica', 'Joyería'];

export function ExploreView({
  sellers,
  products,
  latamCountry = 'BO',
  followedSellers,
  onToggleFollow,
  onOpenSeller,
  onOpenProduct,
  onBuyNow,
  onBackToFeed,
}: ExploreViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'Todos' || p.category === selectedCategory;
    const seller = sellers.find((s) => s.id === p.sellerId);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (seller?.name.toLowerCase().includes(q) ?? false);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8 pb-24 lg:pb-12">
      {/* Header + Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          {onBackToFeed && (
            <button
              onClick={onBackToFeed}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver al feed vertical
            </button>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Catálogo de comercios y productos
          </h1>
          <p className="text-sm text-zinc-400">
            Emprendimientos con precios adaptados a tu moneda LATAM y liquidación referencial en Solana Devnet.
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar producto o tienda…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1B22] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
          />
        </div>
      </div>

      {/* Sellers Strip */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-white">Tiendas destacadas (Demo)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sellers.map((seller) => {
            const isFollowing = !!followedSellers[seller.id];
            const followers = seller.followersCount + (isFollowing ? 1 : 0);

            return (
              <div
                key={seller.id}
                className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => onOpenSeller(seller)}
                    className="flex items-center gap-3 text-left min-w-0 group"
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                      style={{ backgroundColor: seller.avatarColor }}
                    >
                      {seller.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white group-hover:underline truncate">
                        {seller.name}
                      </div>
                      <div className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{seller.city}</span>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => onToggleFollow(seller.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      isFollowing
                        ? 'bg-white/10 text-white'
                        : 'bg-[#10B981] hover:bg-[#059669] text-[#071014]'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Siguiendo
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        Seguir
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs text-zinc-400">
                  <span className="tabular-nums">
                    {followers.toLocaleString('es-BO')} seguidores · {seller.rating.toFixed(1)}{' '}
                    <Star className="w-3 h-3 inline text-amber-400 fill-amber-400 -mt-0.5" />
                  </span>
                  <button
                    onClick={() => onOpenSeller(seller)}
                    className="text-white hover:text-[#10B981] font-medium transition-colors"
                  >
                    Ver perfil →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Filter Tabs + 3-Column Product Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-white">Productos disponibles</h2>
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#0D1B22] border border-white/10">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#10B981] text-[#071014] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#0D1B22] border border-white/10 text-center text-sm text-zinc-400">
            No encontramos productos con ese filtro. Prueba otra categoría.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const seller = sellers.find((s) => s.id === product.sellerId);
              return (
                <article
                  key={product.id}
                  className="rounded-2xl bg-[#0D1B22] border border-white/10 overflow-hidden flex flex-col justify-between group hover:border-white/25 transition-colors"
                >
                  <div>
                    <button
                      onClick={() => onOpenProduct(product)}
                      className="block w-full aspect-[4/3] overflow-hidden bg-[#071014]"
                    >
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={product.title}
                      />
                    </button>

                    <div className="p-4 space-y-2">
                      <div className="text-xs text-zinc-400 truncate">
                        {seller?.name} <span aria-hidden="true">·</span> {seller?.city}
                      </div>
                      <button
                        onClick={() => onOpenProduct(product)}
                        className="text-left block text-base font-semibold text-white hover:underline line-clamp-1"
                      >
                        {product.title}
                      </button>
                      <div className="flex items-baseline justify-between gap-2 pt-1">
                        <span className="text-lg font-bold text-white tabular-nums">
                          {formatLatamPrice(product.priceBs, latamCountry)}
                        </span>
                        <span className="font-mono text-xs text-[#10B981] tabular-nums">
                          ≈ {product.priceSolDemo.toFixed(4)} SOL ref.
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                    <button
                      onClick={() => onOpenProduct(product)}
                      className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-semibold transition-colors"
                    >
                      Ver detalle
                    </button>
                    <button
                      onClick={() =>
                        onBuyNow(product, product.variants[0] || 'Estándar')
                      }
                      className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Comprar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
