import { useMemo, useState } from 'react';
import {
  Bookmark,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import type { Product, ProductReview, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface ShoppingViewProps {
  products: Product[];
  sellers: Seller[];
  reviews: ProductReview[];
  savedProducts: Record<string, boolean>;
  latamCountry: LatamCountryCode;
  initialSearch?: string;
  onToggleSaveProduct: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onOpenSeller: (seller: Seller) => void;
  onAddToCart: (product: Product, variant: string) => void;
  onBuyNow: (product: Product, variant: string) => void;
}

const CATEGORIES = ['Todos', 'Textiles', 'Café y Origen', 'Cuero', 'Cerámica', 'Joyería'];

type SortOption = 'relevancia' | 'precio-asc' | 'precio-desc' | 'rating';

export function ShoppingView({
  products,
  sellers,
  reviews,
  savedProducts,
  latamCountry,
  initialSearch = '',
  onToggleSaveProduct,
  onOpenProduct,
  onOpenSeller,
  onAddToCart,
  onBuyNow,
}: ShoppingViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedCity, setSelectedCity] = useState('Todas');
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [maxPriceBs, setMaxPriceBs] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('relevancia');

  const cities = useMemo(
    () => ['Todas', ...Array.from(new Set(sellers.map((s) => s.city)))],
    [sellers],
  );

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxP = Number(maxPriceBs) || 0;

    const filtered = products.filter((p) => {
      if (p.isActive === false) return false;
      const seller = sellers.find((s) => s.id === p.sellerId);
      if (seller?.suspended) return false;
      if (selectedCategory !== 'Todos' && p.category !== selectedCategory) return false;
      if (selectedCity !== 'Todas' && seller?.city !== selectedCity) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (maxP > 0 && p.priceBs > maxP) return false;
      if (q) {
        const matchesText =
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (seller?.name.toLowerCase().includes(q) ?? false);
        if (!matchesText) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'precio-asc') return a.priceBs - b.priceBs;
      if (sortBy === 'precio-desc') return b.priceBs - a.priceBs;
      if (sortBy === 'rating') {
        const sA = sellers.find((s) => s.id === a.sellerId)?.rating || 4.8;
        const sB = sellers.find((s) => s.id === b.sellerId)?.rating || 4.8;
        return sB - sA;
      }
      return 0;
    });
  }, [products, sellers, searchQuery, selectedCategory, selectedCity, onlyInStock, maxPriceBs, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 pb-24 lg:pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Shopping · Marketplace
          </h1>
          <p className="text-sm text-zinc-400">
            Catálogo unificado de tiendas verificadas con compra protegida en Escrow y despacho nacional e internacional.
          </p>
        </div>

        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar producto, material o tienda…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1B22] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
          />
        </div>
      </div>

      {/* Filters & Sort Toolbar */}
      <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#071014] border border-white/10">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#10B981] text-[#071014] font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filtros:
            </span>
            <select
              aria-label="Filtrar por ciudad"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#071014] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'Todas' ? 'Todas las ciudades' : c}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              value={maxPriceBs}
              onChange={(e) => setMaxPriceBs(e.target.value)}
              placeholder="Precio máx (Bs)"
              className="w-32 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#071014] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981] tabular-nums"
            />

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#071014] border border-white/15 text-zinc-200 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="accent-[#10B981]"
              />
              Solo con stock
            </label>

            <select
              aria-label="Ordenar productos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#071014] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
            >
              <option value="relevancia">Orden: Relevancia</option>
              <option value="rating">Mejor calificados</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span className="tabular-nums">
          Mostrando {visibleProducts.length} {visibleProducts.length === 1 ? 'producto' : 'productos'}
        </span>
      </div>

      {/* 3-Column Uniform Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#0D1B22] border border-white/10 text-center space-y-2">
          <div className="text-base font-semibold text-white">Sin coincidencias</div>
          <p className="text-sm text-zinc-400">
            Prueba quitando algún filtro o cambiando la categoría seleccionada.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProducts.map((product) => {
            const seller = sellers.find((s) => s.id === product.sellerId);
            const productReviews = reviews.filter((r) => r.productId === product.id);
            const isSaved = !!savedProducts[product.id];
            const defaultVariant = product.variants[0] || 'Estándar';

            return (
              <article
                key={product.id}
                className="rounded-2xl bg-[#0D1B22] border border-white/10 overflow-hidden flex flex-col justify-between group hover:border-white/25 transition-colors"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full bg-[#071014] overflow-hidden">
                    <button
                      onClick={() => onOpenProduct(product)}
                      className="block w-full h-full"
                    >
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={product.title}
                      />
                    </button>
                    <button
                      onClick={() => onToggleSaveProduct(product.id)}
                      aria-label={isSaved ? 'Quitar de guardados' : 'Guardar producto'}
                      className={`absolute top-3 right-3 w-9 h-9 rounded-xl backdrop-blur-md flex items-center justify-center border transition-colors ${
                        isSaved
                          ? 'bg-[#10B981] text-[#071014] border-[#10B981]'
                          : 'bg-black/60 text-white border-white/15 hover:bg-black/80'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      {seller ? (
                        <button
                          onClick={() => onOpenSeller(seller)}
                          className="hover:text-white truncate text-left"
                        >
                          {seller.name} <span aria-hidden="true">·</span> {seller.city}
                        </button>
                      ) : (
                        <span>{product.category}</span>
                      )}
                      <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {(seller?.rating || 4.9).toFixed(1)}
                        {productReviews.length > 0 && ` (${productReviews.length})`}
                      </span>
                    </div>

                    <button
                      onClick={() => onOpenProduct(product)}
                      className="text-left block text-base font-semibold text-white hover:underline line-clamp-1"
                    >
                      {product.title}
                    </button>

                    <div className="text-xs text-zinc-400 tabular-nums">
                      {product.category} <span aria-hidden="true">·</span>{' '}
                      {product.stock > 0 ? `${product.stock} disponibles` : 'Agotado'}
                    </div>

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

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    onClick={() => onAddToCart(product, defaultVariant)}
                    disabled={product.stock <= 0}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Carrito
                  </button>
                  <button
                    onClick={() => onBuyNow(product, defaultVariant)}
                    disabled={product.stock <= 0}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[#071014] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Comprar ahora
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
