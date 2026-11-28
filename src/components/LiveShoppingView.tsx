import { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  Heart,
  MessageCircle,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveChatMessage, Product, Seller } from '../types';
import { formatLatamPrice, type LatamCountryCode } from '../lib/latamCurrency';
import {
  INITIAL_LIVE_CHAT,
  LIVE_SHOWROOM_IMAGE,
  SIMULATED_LIVE_CHAT_QUEUE,
} from '../data/demoData';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';

interface LiveShoppingViewProps {
  seller: Seller;
  pinnedProduct: Product;
  liveTitle: string;
  initialMessages: LiveChatMessage[];
  latamCountry?: LatamCountryCode;
  isFollowing: boolean;
  onToggleFollow: (sellerId: string) => void;
  onSendLiveMessage: (text: string) => Promise<void> | void;
  onOpenSeller: (seller: Seller) => void;
  onOpenProduct: (product: Product) => void;
  onBuyNow: (product: Product, variant: string) => void;
  onCloseLive: () => void;
}

export function LiveShoppingView({
  seller,
  pinnedProduct,
  liveTitle,
  initialMessages,
  latamCountry = 'BO',
  isFollowing,
  onToggleFollow,
  onSendLiveMessage,
  onOpenSeller,
  onOpenProduct,
  onBuyNow,
  onCloseLive,
}: LiveShoppingViewProps) {
  const [messages, setMessages] = useState<LiveChatMessage[]>(
    initialMessages.length > 0 ? initialMessages : INITIAL_LIVE_CHAT,
  );
  const [chatInput, setChatInput] = useState('');
  const [viewerCount, setViewerCount] = useState(142);
  const [likesCount, setLikesCount] = useState(1284);
  const [liked, setLiked] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(
    pinnedProduct.variants[0] || 'Talla 6',
  );
  const [floatingHearts, setFloatingHearts] = useState<number[]>([]);

  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  useEffect(() => {
    setSelectedVariant(pinnedProduct.variants[0] || 'Estándar');
  }, [pinnedProduct.id, pinnedProduct.variants]);

  useEffect(() => {
    let queueIdx = 0;
    const timer = window.setInterval(() => {
      const nextMsg = SIMULATED_LIVE_CHAT_QUEUE[queueIdx % SIMULATED_LIVE_CHAT_QUEUE.length];
      queueIdx += 1;
      setMessages((prev) => [
        ...prev.slice(-28),
        {
          id: `sim-${Date.now()}`,
          author: nextMsg.author,
          text: nextMsg.text,
          isDemo: true,
          timestamp: new Date().toLocaleTimeString('es-BO', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
      setViewerCount((v) => v + (queueIdx % 2 === 0 ? 3 : -1));
    }, 7500);

    return () => window.clearInterval(timer);
  }, []);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');
    await onSendLiveMessage(trimmed);
  };

  const triggerHeart = () => {
    if (!liked) {
      setLiked(true);
      setLikesCount((c) => c + 1);
    }
    const id = Date.now() + Math.random();
    setFloatingHearts((prev) => [...prev.slice(-6), id]);
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((item) => item !== id));
    }, 1100);
  };

  const recentOverlayMsgs = messages.slice(-4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 pb-24 lg:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Main Live Stream Stage modeled on the user's mobile Live Shopping screen */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="relative aspect-[9/13] sm:aspect-video w-full rounded-2xl overflow-hidden bg-[#0D1B22] border border-white/10 shadow-2xl">
            <ResilientImage
              src={LIVE_SHOWROOM_IMAGE}
              alt="Transmisión demostrativa de Joyas Bolivianita"
              className="w-full h-full object-cover animate-kenburns"
              fallbackTitle={seller.name}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/55 pointer-events-none" />

            {/* Top Live Header matching Image 1 */}
            <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
              <div className="flex items-center gap-2 min-w-0">
                <div className="px-2.5 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 inline-flex items-center gap-2 min-w-0">
                  <BrandMark className="w-6 h-6 shrink-0" />
                  <span className="text-xs font-bold text-white truncate">
                    Comercio Conect
                  </span>
                </div>
                <div className="px-2.5 py-1 rounded-md bg-red-600 text-white text-[11px] font-bold tracking-wide shrink-0">
                  EN VIVO
                </div>
                <div className="px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md text-white text-[11px] font-semibold inline-flex items-center gap-1 tabular-nums shrink-0">
                  <Eye className="w-3.5 h-3.5" />
                  {viewerCount}
                </div>
              </div>

              <button
                onClick={onCloseLive}
                className="min-h-[36px] min-w-[36px] rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/80 shrink-0"
                aria-label="Salir de la sala Live"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Honest Demo Disclosure Sub-caption */}
            <div className="absolute top-14 left-3.5 z-10 text-[11px] text-zinc-200 bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-md max-w-[calc(100%-5rem)] truncate">
              {liveTitle} · Transmisión simulada · {seller.name} ({seller.city})
            </div>

            {/* Right Action Bar on Live Stage (Avatar +, Heart, Comment, Share, Green Bag) */}
            <div className="absolute right-3 bottom-24 z-10 flex flex-col items-center gap-3">
              <div className="relative mb-1">
                <button
                  onClick={() => onOpenSeller(seller)}
                  className="w-11 h-11 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold text-white shadow-lg"
                  style={{ backgroundColor: seller.avatarColor }}
                >
                  {seller.avatarInitials}
                </button>
                <button
                  onClick={() => onToggleFollow(seller.id)}
                  className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-xs shadow ${
                    isFollowing ? 'bg-[#10B981] text-[#071014]' : 'bg-red-500 text-white'
                  }`}
                  aria-label="Seguir vendedor"
                >
                  {isFollowing ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                </button>
              </div>

              <button
                onClick={triggerHeart}
                className="flex flex-col items-center gap-0.5 text-white"
                aria-label="Dar me gusta en vivo"
              >
                <Heart
                  className={`w-6 h-6 ${liked ? 'text-red-500 fill-red-500' : 'text-white'}`}
                />
                <span className="text-[11px] font-semibold tabular-nums">{likesCount}</span>
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('live-chat-input');
                  el?.focus();
                }}
                className="flex flex-col items-center gap-0.5 text-white"
                aria-label="Ir al chat"
              >
                <MessageCircle className="w-6 h-6" />
                <span className="text-[11px] font-semibold tabular-nums">{messages.length}</span>
              </button>

              <button
                onClick={() => void navigator.clipboard?.writeText(window.location.href)}
                className="flex flex-col items-center gap-0.5 text-white"
                aria-label="Compartir sala en vivo"
              >
                <Share2 className="w-6 h-6" />
              </button>

              <button
                onClick={() => onOpenProduct(pinnedProduct)}
                className="w-10 h-10 rounded-full bg-[#10B981] text-[#071014] flex items-center justify-center shadow-lg"
                aria-label="Abrir catálogo del producto fijado"
              >
                <ShoppingBag className="w-5 h-5" />
              </button>
            </div>

            {/* Floating Hearts */}
            <div className="absolute right-7 bottom-40 pointer-events-none">
              <AnimatePresence>
                {floatingHearts.map((id) => (
                  <motion.div
                    key={id}
                    initial={{ opacity: 1, y: 0, scale: 0.7 }}
                    animate={{ opacity: 0, y: -90, scale: 1.25 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1 }}
                    className="absolute bottom-0 right-0"
                  >
                    <Heart className="w-7 h-7 text-red-500 fill-red-500" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Overlaid Recent Live Chat Lines on bottom-left (matching Image 1) */}
            <div className="absolute left-3.5 right-20 bottom-24 z-10 space-y-1.5 pointer-events-none">
              {recentOverlayMsgs.map((msg) => (
                <div
                  key={`ov-${msg.id}`}
                  className="text-xs leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                >
                  <span
                    className={`font-bold mr-1.5 ${
                      msg.isSeller ? 'text-[#10B981]' : 'text-zinc-200'
                    }`}
                  >
                    {msg.author}
                  </span>
                  <span className="text-white">{msg.text}</span>
                </div>
              ))}
            </div>

            {/* Pinned Product Card at bottom of stream matching Image 1 */}
            <div className="absolute left-3.5 right-3.5 bottom-3.5 z-10 p-2.5 rounded-xl bg-white text-[#071014] shadow-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-200 shrink-0">
                  <ResilientImage
                    src={pinnedProduct.imageUrl}
                    alt={pinnedProduct.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={pinnedProduct.title}
                  />
                  <span className="absolute top-0.5 left-0.5 px-1 py-0.5 rounded bg-red-600 text-[9px] font-bold text-white leading-none">
                    Pinned
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#071014] truncate">
                    {pinnedProduct.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs tabular-nums mt-0.5">
                    <span className="font-bold text-[#071014]">
                      {formatLatamPrice(pinnedProduct.priceBs, latamCountry)}
                    </span>
                    <span className="font-mono text-[#0F766E] font-semibold">
                      ≈ {pinnedProduct.priceSolDemo.toFixed(3)} SOL
                    </span>
                    <button
                      onClick={() => onOpenProduct(pinnedProduct)}
                      className="text-zinc-600 underline hover:text-[#071014]"
                    >
                      Ver catálogo
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onBuyNow(pinnedProduct, selectedVariant)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-bold shrink-0 transition-colors"
              >
                Comprar 1-Tap
              </button>
            </div>
          </div>

          {/* Variant Selector & Escrow Assurance Strip below Live */}
          <div className="p-4 rounded-2xl bg-[#0D1B22] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-400 mr-1">Selecciona talla:</span>
              {pinnedProduct.variants.map((variant) => (
                <button
                  key={variant}
                  onClick={() => setSelectedVariant(variant)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    selectedVariant === variant
                      ? 'bg-white text-[#071014] border-white'
                      : 'bg-[#071014] text-zinc-300 border-white/15 hover:border-white/30'
                  }`}
                >
                  {variant}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>1 SOL ≈ 1,050 Bs (referencial demo) · Custodia Solana Devnet</span>
            </div>
          </div>
        </div>

        {/* Right Live Chat Column */}
        <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#0D1B22] border border-white/10 flex flex-col h-[420px] lg:h-auto lg:min-h-[540px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Chat en vivo</span>
            <span className="text-[11px] text-zinc-400">Actividad demo simulada</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      msg.isSeller ? 'text-[#10B981]' : 'text-white'
                    }`}
                  >
                    {msg.author}
                  </span>
                  {msg.isSeller && (
                    <span className="text-[10px] font-semibold text-[#10B981]">Vendedora</span>
                  )}
                  <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
                <p className="text-sm text-zinc-300 leading-snug">{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => void handleSendChat(e)}
            className="p-3.5 border-t border-white/10 bg-[#071014]/60 flex items-center gap-2"
          >
            <input
              id="live-chat-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Pregunta en el chat en vivo…"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
            />
            <button
              type="submit"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] flex items-center justify-center transition-colors"
              aria-label="Enviar mensaje al chat en vivo"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
