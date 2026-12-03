import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { FeedMode, Product, ReelComment, Seller, VideoReel } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import { ResilientImage } from './ResilientImage';

interface FeedViewProps {
  reels: VideoReel[];
  sellers: Seller[];
  products: Product[];
  feedMode: FeedMode;
  latamCountry?: LatamCountryCode;
  onChangeFeedMode: (mode: FeedMode) => void;
  onOpenShopping: () => void;
  followedSellers: Record<string, boolean>;
  likedReels: Record<string, boolean>;
  savedProducts?: Record<string, boolean>;
  commentsByReel: Record<string, ReelComment[]>;
  onToggleFollow: (sellerId: string) => void;
  onToggleLike: (reelId: string) => void;
  onToggleSaveProduct?: (productId: string) => void;
  onAddToCart?: (product: Product, variant: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onOpenSeller: (seller: Seller) => void;
  onOpenProduct: (product: Product) => void;
  onBuyNow: (product: Product, variant: string) => void;
}

const CITIES = ['Todas', 'La Paz', 'Cochabamba', 'Santa Cruz'];

export function FeedView({
  reels,
  sellers,
  products,
  feedMode,
  latamCountry = 'BO',
  onChangeFeedMode,
  onOpenShopping,
  followedSellers,
  likedReels,
  savedProducts = {},
  commentsByReel,
  onToggleFollow,
  onToggleLike,
  onToggleSaveProduct,
  onAddToCart,
  onAddComment,
  onOpenSeller,
  onOpenProduct,
  onBuyNow,
}: FeedViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedCity, setSelectedCity] = useState('Todas');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progressSec, setProgressSec] = useState(0);
  const [desktopTab, setDesktopTab] = useState<'product' | 'others' | 'comments'>(
    'product',
  );
  const [mobileCommentsOpen, setMobileCommentsOpen] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const lastTapRef = useRef<number>(0);

  const followedIds = Object.keys(followedSellers).filter((id) => followedSellers[id]);

  const filteredReels = reels.filter((reel) => {
    const seller = sellers.find((s) => s.id === reel.sellerId);
    const product = products.find((p) => p.id === reel.productId);

    if (feedMode === 'siguiendo') {
      if (!followedSellers[reel.sellerId]) return false;
    }

    const cityMatch =
      feedMode !== 'cerca-de-mi' ||
      selectedCity === 'Todas' ||
      (seller?.city.toLowerCase().includes(selectedCity.toLowerCase()) ?? false);

    const q = searchQuery.trim().toLowerCase();
    const qMatch =
      !q ||
      reel.title.toLowerCase().includes(q) ||
      reel.caption.toLowerCase().includes(q) ||
      (seller?.name.toLowerCase().includes(q) ?? false) ||
      (product?.title.toLowerCase().includes(q) ?? false);

    return cityMatch && qMatch;
  });

  const isEmptyFollowing = feedMode === 'siguiendo' && filteredReels.length === 0;
  const displayReels = isEmptyFollowing
    ? []
    : filteredReels.length > 0
      ? filteredReels
      : reels;

  const safeIndex = Math.min(activeIndex, Math.max(0, displayReels.length - 1));
  const activeReel = displayReels[safeIndex] || reels[0];
  const activeSeller = sellers.find((s) => s.id === activeReel?.sellerId) || sellers[0];
  const activeProduct = products.find((p) => p.id === activeReel?.productId) || products[0];
  const activeComments = commentsByReel[activeReel?.id] || activeReel?.comments || [];
  const otherProducts = products.filter((p) => p.id !== activeProduct.id);

  useEffect(() => {
    setActiveIndex(0);
    setProgressSec(0);
  }, [feedMode]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || displayReels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              setProgressSec(0);
              setIsPaused(false);
            }
          }
        }
      },
      { root: container, threshold: [0.6] },
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [displayReels.length, feedMode]);

  useEffect(() => {
    if (!activeReel) return;
    Object.entries(videoRefs.current).forEach(([id, vid]) => {
      if (!vid) return;
      vid.muted = isMuted;
      if (id === activeReel.id && !isPaused && !isEmptyFollowing) {
        void vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [activeReel, isPaused, isMuted, isEmptyFollowing]);

  useEffect(() => {
    if (isPaused || !activeReel || isEmptyFollowing || activeReel.videoUrl) return;
    const interval = window.setInterval(() => {
      setProgressSec((prev) => {
        const next = prev + 0.25;
        return next >= activeReel.durationSec ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPaused, activeReel, isEmptyFollowing]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(Math.min(displayReels.length - 1, safeIndex + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(Math.max(0, safeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, displayReels.length]);

  const scrollToIndex = (index: number) => {
    const el = cardRefs.current[index];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleVideoTap = (reelId: string) => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      if (!likedReels[reelId]) {
        onToggleLike(reelId);
      }
      setHeartBurstId(reelId);
      setTimeout(() => setHeartBurstId(null), 700);
    } else {
      setIsPaused((p) => !p);
    }
    lastTapRef.current = now;
  };

  const handleSubscribeWithFeedback = (seller: Seller) => {
    const wasFollowing = !!followedSellers[seller.id];
    onToggleFollow(seller.id);
    setToastMsg(
      wasFollowing
        ? `Dejaste de seguir a ${seller.name}`
        : `Suscrito a ${seller.name} · Ahora aparece en Siguiendo`,
    );
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleShare = async (reel: VideoReel) => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore
    }
    setToastMsg(`Enlace copiado: ${reel.title}`);
    setTimeout(() => setToastMsg(null), 2200);
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentInput.trim();
    if (!trimmed || !activeReel) return;
    onAddComment(activeReel.id, trimmed);
    setCommentInput('');
  };

  const chosenVariant =
    selectedVariantByProduct[activeProduct.id] || activeProduct.variants[0] || 'Estándar';

  return (
    <div className="h-[calc(100dvh-52px-64px)] lg:h-dvh flex items-stretch justify-center overflow-hidden relative">
      {/* Center Vertical Video Feed Stage */}
      <div className="flex-1 flex flex-col relative bg-[#071014] h-full overflow-hidden">
        {/* TikTok-style Top Navigation Bar (Siguiendo | Para ti | En Vivo | Cerca de mí | Productos) */}
        <div className="px-3 sm:px-5 py-2.5 border-b border-white/10 bg-[#071014]/95 backdrop-blur-md z-20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => onChangeFeedMode('siguiendo')}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                feedMode === 'siguiendo'
                  ? 'bg-[#10B981] text-[#071014]'
                  : 'bg-[#0D1B22] text-zinc-300 hover:text-white border border-white/10'
              }`}
            >
              Siguiendo{followedIds.length > 0 ? ` (${followedIds.length})` : ''}
            </button>

            <button
              onClick={() => onChangeFeedMode('para-ti')}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                feedMode === 'para-ti'
                  ? 'bg-white text-[#071014]'
                  : 'bg-[#0D1B22] text-zinc-300 hover:text-white border border-white/10'
              }`}
            >
              Para ti
            </button>

            <button
              onClick={() => onChangeFeedMode('en-vivo')}
              className="min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-[#0D1B22] text-zinc-200 hover:text-white border border-white/10 inline-flex items-center gap-1.5 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-red-500" />
              En Vivo
            </button>

            <button
              onClick={() => onChangeFeedMode('cerca-de-mi')}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors ${
                feedMode === 'cerca-de-mi'
                  ? 'bg-[#10B981] text-[#071014]'
                  : 'bg-[#0D1B22] text-zinc-300 hover:text-white border border-white/10'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Cerca de mí
            </button>

            <button
              onClick={onOpenShopping}
              className="min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-[#0D1B22] text-zinc-200 hover:text-white border border-white/10 inline-flex items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#10B981]" />
              Shopping ({products.length})
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {searchOpen ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar…"
                  className="w-36 sm:w-44 px-3 py-1 rounded-lg bg-[#0D1B22] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
                />
                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="min-h-[32px] min-w-[32px] rounded-lg bg-white/5 text-zinc-300 flex items-center justify-center"
                  aria-label="Cerrar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="min-h-[34px] min-w-[34px] rounded-lg bg-[#0D1B22] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
                aria-label="Buscar en feed"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setIsMuted((m) => !m)}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-[#0D1B22] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
              aria-label={isMuted ? 'Activar audio demo' : 'Silenciar audio demo'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* City Filter Sub-bar when Cerca de mí is active */}
        {feedMode === 'cerca-de-mi' && (
          <div className="px-4 py-2 bg-[#0D1B22] border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
            <span className="text-[11px] text-zinc-400 whitespace-nowrap">Ciudad:</span>
            {CITIES.map((city) => (
              <button
                key={city}
                onClick={() => {
                  setSelectedCity(city);
                  setActiveIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCity === city
                    ? 'bg-[#10B981] text-[#071014] font-semibold'
                    : 'bg-white/5 text-zinc-300 hover:text-white'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        )}

        {/* Empty "Siguiendo" State: Discover & Subscribe Like TikTok */}
        {isEmptyFollowing ? (
          <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <div className="w-full max-w-lg rounded-2xl bg-[#0D1B22] border border-white/10 p-6 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-white">Tu feed de suscripciones</h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Aún no te suscribiste a ningún vendedor. Toca <strong>Suscribirse</strong> en las tiendas que te interesen para ver sus videos aquí al instante.
                </p>
              </div>

              <div className="space-y-2.5">
                {sellers.map((seller) => (
                  <div
                    key={seller.id}
                    className="p-3 rounded-xl bg-[#071014] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <button
                      onClick={() => onOpenSeller(seller)}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: seller.avatarColor }}
                      >
                        {seller.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {seller.name}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          {seller.category} · {seller.city}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => handleSubscribeWithFeedback(seller)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Suscribirse
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  onClick={() => onChangeFeedMode('para-ti')}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white"
                >
                  Descubrir videos en Para ti
                </button>
                <button
                  onClick={onOpenShopping}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#10B981]"
                >
                  Ir a Shopping ({products.length})
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Scroll Snap Vertical Feed */
          <div className="relative flex-1 overflow-hidden">
            <div
              ref={scrollContainerRef}
              className="w-full h-full overflow-y-scroll snap-y-mandatory no-scrollbar flex flex-col items-center"
            >
              {displayReels.map((reel, idx) => {
                const seller = sellers.find((s) => s.id === reel.sellerId) || sellers[0];
                const product = products.find((p) => p.id === reel.productId) || products[0];
                const isFollowing = !!followedSellers[seller.id];
                const isLiked = !!likedReels[reel.id];
                const comments = commentsByReel[reel.id] || reel.comments;
                const totalLikes = reel.likesCount + (isLiked ? 1 : 0);
                const isActive = idx === safeIndex;
                const progressPct = isActive
                  ? Math.min(100, (progressSec / reel.durationSec) * 100)
                  : 0;

                return (
                  <div
                    key={reel.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-index={idx}
                    className="w-full h-full min-h-full snap-start-always flex items-center justify-center lg:py-3"
                  >
                    <div className="relative w-full h-full lg:h-[calc(100%-0.5rem)] lg:max-h-[780px] lg:aspect-[9/16] lg:w-auto lg:rounded-2xl overflow-hidden bg-[#0D1B22] lg:border lg:border-white/10 shadow-2xl">
                      <div
                        onClick={() => handleVideoTap(reel.id)}
                        className="absolute inset-0 cursor-pointer select-none overflow-hidden"
                        role="button"
                        tabIndex={0}
                        aria-label={`${isPaused ? 'Reproducir' : 'Pausar'} video: ${reel.title}`}
                        onKeyDown={(e) => {
                          if (e.key === ' ') {
                            e.preventDefault();
                            setIsPaused((p) => !p);
                          }
                        }}
                      >
                        {reel.videoUrl ? (
                          <video
                            ref={(el) => {
                              videoRefs.current[reel.id] = el;
                            }}
                            src={reel.videoUrl}
                            poster={reel.videoPosterUrl}
                            loop
                            playsInline
                            muted={isMuted}
                            onTimeUpdate={(e) => {
                              if (!isActive) return;
                              const vid = e.currentTarget;
                              if (vid.duration > 0) {
                                const ratio = vid.currentTime / vid.duration;
                                setProgressSec(ratio * reel.durationSec);
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ResilientImage
                            src={reel.videoPosterUrl}
                            alt={reel.title}
                            className={`w-full h-full object-cover transition-transform duration-700 ${
                              isActive && !isPaused ? 'animate-kenburns' : ''
                            }`}
                            fallbackTitle={reel.title}
                          />
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/30 pointer-events-none" />

                        {isActive && isPaused && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
                              <Play className="w-7 h-7 fill-white ml-1" />
                            </div>
                          </div>
                        )}

                        <AnimatePresence>
                          {heartBurstId === reel.id && (
                            <motion.div
                              initial={{ scale: 0.4, opacity: 0 }}
                              animate={{ scale: 1.25, opacity: 1 }}
                              exit={{ scale: 1.6, opacity: 0 }}
                              transition={{ duration: 0.45 }}
                              className="absolute inset-0 flex items-center justify-center pointer-events-none"
                            >
                              <Heart className="w-24 h-24 text-[#10B981] fill-[#10B981] drop-shadow-xl" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Right Vertical Social Actions */}
                      <div className="absolute right-3 bottom-24 z-10 flex flex-col items-center gap-3.5">
                        <div className="relative mb-1">
                          <button
                            onClick={() => onOpenSeller(seller)}
                            className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center text-sm font-bold text-white shadow-lg"
                            style={{ backgroundColor: seller.avatarColor }}
                            aria-label={`Abrir perfil de ${seller.name}`}
                          >
                            {seller.avatarInitials}
                          </button>
                          <button
                            onClick={() => handleSubscribeWithFeedback(seller)}
                            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center shadow transition-colors ${
                              isFollowing
                                ? 'bg-[#10B981] text-[#071014]'
                                : 'bg-red-500 text-white'
                            }`}
                            aria-label={
                              isFollowing
                                ? `Dejar de seguir a ${seller.name}`
                                : `Suscribirse a ${seller.name}`
                            }
                          >
                            {isFollowing ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <button
                          onClick={() => onToggleLike(reel.id)}
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white"
                          aria-label={`Me gusta (${totalLikes})`}
                        >
                          <Heart
                            className={`w-7 h-7 transition-transform active:scale-125 ${
                              isLiked ? 'text-red-500 fill-red-500' : 'text-white'
                            }`}
                          />
                          <span className="text-xs font-semibold tabular-nums">{totalLikes}</span>
                        </button>

                        <button
                          onClick={() => {
                            if (window.innerWidth >= 1280) {
                              setDesktopTab('comments');
                            } else {
                              setMobileCommentsOpen(true);
                            }
                          }}
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white"
                          aria-label={`Comentarios (${comments.length})`}
                        >
                          <MessageCircle className="w-7 h-7" />
                          <span className="text-xs font-semibold tabular-nums">
                            {comments.length}
                          </span>
                        </button>

                        <button
                          onClick={() => void handleShare(reel)}
                          className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white"
                          aria-label="Compartir"
                        >
                          <Share2 className="w-6 h-6" />
                          <span className="text-xs font-semibold tabular-nums">
                            {reel.sharesCount}
                          </span>
                        </button>

                        {onToggleSaveProduct && (
                          <button
                            onClick={() => {
                              onToggleSaveProduct(product.id);
                              setToastMsg(
                                savedProducts[product.id]
                                  ? 'Quitado de guardados'
                                  : 'Producto guardado en tu perfil',
                              );
                              setTimeout(() => setToastMsg(null), 2000);
                            }}
                            className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white"
                            aria-label="Guardar producto"
                          >
                            <Bookmark
                              className={`w-6 h-6 ${
                                savedProducts[product.id]
                                  ? 'text-[#10B981] fill-[#10B981]'
                                  : 'text-white'
                              }`}
                            />
                            <span className="text-[11px] font-semibold">Guardar</span>
                          </button>
                        )}

                        <button
                          onClick={onOpenShopping}
                          className="w-11 h-11 rounded-full bg-[#10B981] text-[#071014] flex items-center justify-center shadow-lg hover:bg-[#059669] transition-colors"
                          aria-label="Ir a Shopping"
                          title="Ir a Shopping"
                        >
                          <ShoppingBag className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Bottom Left Seller + Subscribe + Linked Product Card */}
                      <div className="absolute left-3.5 right-16 bottom-4 z-10 space-y-2.5">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => onOpenSeller(seller)}
                              className="text-sm font-bold text-white hover:underline text-left"
                            >
                              {seller.handle}
                            </button>
                            <button
                              onClick={() => handleSubscribeWithFeedback(seller)}
                              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                                isFollowing
                                  ? 'bg-white/15 text-white'
                                  : 'bg-[#10B981] text-[#071014]'
                              }`}
                            >
                              {isFollowing ? 'Suscrito ✓' : '+ Suscribirse'}
                            </button>
                            <span className="text-xs text-zinc-300">· {seller.city}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-zinc-100 leading-snug line-clamp-2">
                            {reel.caption}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-white/95 text-[#071014] shadow-xl flex items-center justify-between gap-2.5">
                          <button
                            onClick={() => onOpenProduct(product)}
                            className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                          >
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-zinc-200 shrink-0">
                              <ResilientImage
                                src={product.imageUrl}
                                alt={product.title}
                                className="w-full h-full object-cover"
                                fallbackTitle={product.title}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#071014] truncate">
                                {product.title}
                              </div>
                              <div className="text-[11px] text-zinc-600 tabular-nums mt-0.5">
                                <span className="font-bold text-[#071014]">
                                  {formatLatamPrice(product.priceBs, latamCountry)}
                                </span>
                                {' · '}
                                <span className="font-mono text-[#0F766E] font-semibold">
                                  ≈ {product.priceSolDemo.toFixed(3)} SOL
                                </span>
                              </div>
                            </div>
                          </button>

                          <button
                            onClick={() =>
                              onBuyNow(product, product.variants[0] || 'Estándar')
                            }
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold shrink-0 transition-colors"
                          >
                            Comprar 1-Tap
                          </button>
                        </div>
                      </div>

                      {/* Playback Progress Bar */}
                      <div className="absolute left-0 right-0 bottom-0 h-1 bg-white/15 z-20">
                        <div
                          className="h-full bg-[#10B981] transition-all duration-200"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Prev / Next Reel Controls */}
            <div className="hidden lg:flex flex-col gap-2 absolute right-4 top-1/2 -translate-y-1/2 z-20">
              <button
                onClick={() => scrollToIndex(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="w-10 h-10 rounded-full bg-[#0D1B22] border border-white/15 text-white flex items-center justify-center hover:bg-white/10 disabled:opacity-35 transition-colors"
                aria-label="Video anterior"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <div className="text-[11px] font-mono text-zinc-400 text-center tabular-nums">
                {safeIndex + 1}/{displayReels.length}
              </div>
              <button
                onClick={() =>
                  scrollToIndex(Math.min(displayReels.length - 1, safeIndex + 1))
                }
                disabled={safeIndex === displayReels.length - 1}
                className="w-10 h-10 rounded-full bg-[#0D1B22] border border-white/15 text-white flex items-center justify-center hover:bg-white/10 disabled:opacity-35 transition-colors"
                aria-label="Siguiente video"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsPaused((p) => !p)}
                className="w-10 h-10 rounded-full bg-[#0D1B22] border border-white/15 text-zinc-300 flex items-center justify-center hover:text-white mt-1 transition-colors"
                aria-label={isPaused ? 'Reproducir' : 'Pausar'}
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-white text-[#071014] text-xs font-semibold shadow-xl">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Desktop Right Context Panel: Linked Product | Otros productos | Comentarios */}
      <aside className="hidden xl:flex xl:w-[400px] border-l border-white/10 bg-[#0D1B22] flex-col h-full shrink-0">
        <div className="p-3 border-b border-white/10 grid grid-cols-3 gap-1">
          <button
            onClick={() => setDesktopTab('product')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
              desktopTab === 'product'
                ? 'bg-[#10B981] text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Del video
          </button>
          <button
            onClick={() => setDesktopTab('others')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
              desktopTab === 'others'
                ? 'bg-[#10B981] text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Otros ({otherProducts.length})
          </button>
          <button
            onClick={() => setDesktopTab('comments')}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
              desktopTab === 'comments'
                ? 'bg-[#10B981] text-[#071014]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Chat ({activeComments.length})
          </button>
        </div>

        {desktopTab === 'product' && (
          <div className="p-5 overflow-y-auto flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => onOpenSeller(activeSeller)}
                  className="flex items-center gap-3 min-w-0 text-left group"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: activeSeller.avatarColor }}
                  >
                    {activeSeller.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white group-hover:underline truncate">
                      {activeSeller.name}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {activeSeller.city} · {activeSeller.rating.toFixed(1)} ★
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => handleSubscribeWithFeedback(activeSeller)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                    followedSellers[activeSeller.id]
                      ? 'bg-white/10 text-white'
                      : 'bg-[#10B981] text-[#071014]'
                  }`}
                >
                  {followedSellers[activeSeller.id] ? 'Suscrito ✓' : 'Suscribirse'}
                </button>
              </div>

              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#071014]">
                <ResilientImage
                  src={activeProduct.imageUrl}
                  alt={activeProduct.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={activeProduct.title}
                />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-white leading-snug">
                  {activeProduct.title}
                </h2>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-bold text-white tabular-nums">
                    {formatLatamPrice(activeProduct.priceBs, latamCountry)}
                  </span>
                  <span className="font-mono text-xs text-[#10B981] tabular-nums">
                    ≈ {activeProduct.priceSolDemo.toFixed(4)} SOL (Devnet)
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Valor referencial de demostración para LATAM (1 SOL ≈ 1,050 Bs).
                </p>
                <p className="text-xs text-zinc-300 leading-relaxed pt-1">
                  {activeProduct.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-zinc-400">Selecciona variante</div>
                <div className="flex flex-wrap gap-2">
                  {activeProduct.variants.map((variant) => (
                    <button
                      key={variant}
                      onClick={() =>
                        setSelectedVariantByProduct((prev) => ({
                          ...prev,
                          [activeProduct.id]: variant,
                        }))
                      }
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        chosenVariant === variant
                          ? 'bg-white text-[#071014] border-white'
                          : 'bg-[#071014] text-zinc-300 border-white/15 hover:border-white/30'
                      }`}
                    >
                      {variant}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#071014] border border-white/10 space-y-1.5 text-xs text-zinc-300">
                <div className="font-semibold text-[#10B981] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Compra con Escrow Solana Devnet
                </div>
                <p className="text-zinc-400 leading-relaxed">
                  Tu pago queda retenido en custodia hasta que el vendedor suba evidencia y tú confirmes la entrega.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex gap-2">
                {onAddToCart && (
                  <button
                    onClick={() => {
                      onAddToCart(activeProduct, chosenVariant);
                      setToastMsg(`Agregado al carrito: ${activeProduct.title}`);
                      setTimeout(() => setToastMsg(null), 2200);
                    }}
                    className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Carrito
                  </button>
                )}
                <button
                  onClick={() => onBuyNow(activeProduct, chosenVariant)}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Comprar 1-Tap
                </button>
              </div>
              <button
                onClick={() => setDesktopTab('others')}
                className="w-full min-h-[38px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-medium transition-colors"
              >
                Explorar otros productos ({otherProducts.length})
              </button>
            </div>
          </div>
        )}

        {desktopTab === 'others' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Otros productos disponibles
              </span>
              <button
                onClick={onOpenShopping}
                className="text-xs font-medium text-[#10B981] hover:underline"
              >
                Ir a Shopping →
              </button>
            </div>
            <div className="space-y-2.5">
              {otherProducts.map((item) => {
                const itemSeller = sellers.find((s) => s.id === item.sellerId);
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#071014] border border-white/10 hover:border-white/20 flex items-center gap-3 transition-colors"
                  >
                    <button
                      onClick={() => onOpenProduct(item)}
                      className="w-14 h-14 rounded-lg overflow-hidden bg-zinc-900 shrink-0"
                    >
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallbackTitle={item.title}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        onClick={() => onOpenProduct(item)}
                        className="text-xs font-semibold text-white hover:underline block truncate text-left w-full"
                      >
                        {item.title}
                      </button>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {itemSeller?.name} · {item.category}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <span className="text-xs font-bold text-[#10B981] tabular-nums">
                          {formatLatamPrice(item.priceBs, latamCountry)}{' '}
                          <span className="font-mono text-[10px] text-zinc-400 font-normal">
                            ({item.priceSolDemo.toFixed(3)} SOL)
                          </span>
                        </span>
                        <button
                          onClick={() =>
                            onBuyNow(item, item.variants[0] || 'Estándar')
                          }
                          className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-[#10B981] hover:text-[#071014] text-white text-[11px] font-semibold transition-colors"
                        >
                          Comprar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {desktopTab === 'comments' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-[#071014]/60 border-b border-white/10 text-[11px] text-zinc-400">
              Incluye comentarios precargados de demostración y tus mensajes nuevos.
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeComments.map((comment) => (
                <div key={comment.id} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">{comment.authorName}</span>
                    <span className="text-zinc-500">{comment.timeAgo}</span>
                    {comment.isDemo && (
                      <span className="text-[10px] text-zinc-500">· Demo</span>
                    )}
                  </div>
                  <p className="text-sm text-zinc-300 leading-snug">{comment.text}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={handleSubmitComment}
              className="p-4 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Escribe una pregunta al vendedor…"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] flex items-center justify-center transition-colors"
                aria-label="Enviar comentario"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </aside>

      {/* Mobile Comments Bottom Sheet */}
      {mobileCommentsOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden flex items-end bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-h-[78vh] bg-[#0D1B22] border-t border-white/15 rounded-t-3xl flex flex-col">
            <div className="w-10 h-1.5 bg-zinc-700 rounded-full mx-auto my-3" />
            <div className="px-5 pb-3 border-b border-white/10 flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Comentarios ({activeComments.length})
              </div>
              <button
                onClick={() => setMobileCommentsOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-400"
                aria-label="Cerrar comentarios"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeComments.map((comment) => (
                <div key={comment.id} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">{comment.authorName}</span>
                    <span className="text-zinc-500">{comment.timeAgo}</span>
                  </div>
                  <p className="text-sm text-zinc-300">{comment.text}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={handleSubmitComment}
              className="p-4 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Pregunta sobre envío o stock…"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500"
              />
              <button
                type="submit"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#10B981] text-[#071014] flex items-center justify-center"
                aria-label="Enviar comentario"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
