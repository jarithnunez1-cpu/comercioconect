import { useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Radio,
  Search,
  ShoppingBag,
  Star,
  TrendingUp,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { LiveSessionConfig, Product, Seller, VideoReel } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface ExploreViewProps {
  sellers: Seller[];
  products: Product[];
  reels: VideoReel[];
  liveSession: LiveSessionConfig;
  latamCountry?: LatamCountryCode;
  followedSellers: Record<string, boolean>;
  onToggleFollow: (sellerId: string) => void;
  onOpenSeller: (seller: Seller) => void;
  onOpenProduct: (product: Product) => void;
  onOpenLive: () => void;
  onOpenShopping: (category?: string) => void;
  onAddToCart: (product: Product, variant: string) => void;
  onBuyNow: (product: Product, variant: string) => void;
}

const CATEGORIES = ['Todos', 'Textiles', 'Café y Origen', 'Cuero', 'Cerámica', 'Joyería'];

export function ExploreView({
  sellers,
  products,
  reels,
  liveSession,
  latamCountry = 'BO',
  followedSellers,
  onToggleFollow,
  onOpenSeller,
  onOpenProduct,
  onOpenLive,
  onOpenShopping,
  onAddToCart,
  onBuyNow,
}: ExploreViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const liveSeller = sellers.find((s) => s.id === liveSession.sellerId) || sellers[0];
  const liveProduct = products.find((p) => p.id === liveSession.productId) || products[0];

  const featuredProducts = products
    .filter((p) => {
      if (p.isActive === false) return false;
      const seller = sellers.find((s) => s.id === p.sellerId);
      if (seller?.suspended) return false;
      const matchesCat = selectedCategory === 'Todos' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (seller?.name.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesSearch;
    })
    .slice(0, 6);

  const visibleSellers = sellers.filter((s) => !s.suspended);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8 pb-24 lg:pb-12">
      {/* Header + Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Explorar · Descubre. Conecta. Compra.
          </h1>
          <p className="text-sm text-zinc-400">
            Transmisiones activas en vivo, tiendas populares, tendencias y lanzamientos destacados de la comunidad.
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tiendas, categorías o piezas…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1B22] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
          />
        </div>
      </div>

      {/* Live Shopping Active Showcase (§5 + §8) */}
      {liveSession.isActive && liveSeller && liveProduct && (
        <section className="rounded-2xl bg-[#0D1B22] border border-white/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 aspect-[16/9] lg:aspect-auto bg-[#071014] relative">
            <ResilientImage
              src={liveProduct.imageUrl}
              alt={liveSession.title}
              className="w-full h-full object-cover"
              fallbackTitle={liveSession.title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" />
              En Vivo ahora
            </div>
          </div>

          <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs text-[#10B981] font-semibold">
                Live Shopping · {liveSeller.name} · {liveSeller.city}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {liveSession.title}
              </h2>
              <p className="text-sm text-zinc-300">
                Producto fijado: <strong className="text-white">{liveProduct.title}</strong> —{' '}
                <span className="text-[#10B981] font-semibold tabular-nums">
                  {formatLatamPrice(liveProduct.priceBs, latamCountry)}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onOpenLive}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Radio className="w-4 h-4" />
                Entrar a la transmisión
              </button>
              <button
                onClick={() => onOpenSeller(liveSeller)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Ver tienda anfitriona
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Popular Stores Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Tiendas populares</h2>
          <span className="text-xs text-zinc-400 tabular-nums">
            {visibleSellers.length} canales activos
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleSellers.map((seller) => {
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
                    Abrir tienda →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured & Trending Products */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#10B981]" />
            <h2 className="text-base font-semibold text-white">
              Tendencias y productos destacados
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0D1B22] border border-white/10">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[#10B981] text-[#071014] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              onClick={() => onOpenShopping()}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#10B981] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Ver catálogo completo ({products.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((product) => {
            const seller = sellers.find((s) => s.id === product.sellerId);
            const reelCount = reels.filter((r) => r.productId === product.id && !r.isHidden).length;
            const defaultVariant = product.variants[0] || 'Estándar';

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
                      {reelCount > 0 && ` · ${reelCount} video`}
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
                        ≈ {product.priceSolDemo.toFixed(4)} SOL
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button
                    onClick={() => onAddToCart(product, defaultVariant)}
                    disabled={product.stock <= 0}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-200 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Agregar al carrito
                  </button>
                  <button
                    onClick={() => onBuyNow(product, defaultVariant)}
                    disabled={product.stock <= 0}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[#071014] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Comprar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
