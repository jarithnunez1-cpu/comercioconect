import { useEffect, useState } from 'react';
import { ArrowLeft, Send, ShoppingBag, Store } from 'lucide-react';
import type { DirectChatThread, Product, Seller } from '../types';

interface ChatsViewProps {
  threads: DirectChatThread[];
  sellers: Seller[];
  products: Product[];
  activeThreadId?: string | null;
  onSendMessage: (threadId: string, text: string) => void;
  onOpenSeller: (seller: Seller) => void;
  onBuyNow: (product: Product, variant: string) => void;
}

export function ChatsView({
  threads,
  sellers,
  products,
  activeThreadId,
  onSendMessage,
  onOpenSeller,
  onBuyNow,
}: ChatsViewProps) {
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    activeThreadId || threads[0]?.id || '',
  );
  const [mobileShowThread, setMobileShowThread] = useState(!!activeThreadId);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (activeThreadId) {
      setSelectedThreadId(activeThreadId);
      setMobileShowThread(true);
    }
  }, [activeThreadId]);

  const activeThread = threads.find((t) => t.id === selectedThreadId) || threads[0];
  const activeSeller = sellers.find((s) => s.id === activeThread?.sellerId) || sellers[0];
  const featuredProduct =
    products.find((p) => p.sellerId === activeSeller?.id) || products[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeThread) return;
    onSendMessage(activeThread.id, trimmed);
    setDraft('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8 h-[calc(100dvh-52px-64px)] lg:h-dvh flex flex-col">
      <div className="flex items-baseline justify-between border-b border-white/10 pb-4 mb-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Chats con vendedores</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Coordina variantes, entregas y envíos antes o después de tu depósito en Escrow (mensajes demo)
          </p>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 rounded-2xl bg-[#0D1B22] border border-white/10 overflow-hidden">
        {/* Threads List */}
        <div
          className={`md:col-span-5 lg:col-span-4 border-r border-white/10 overflow-y-auto ${
            mobileShowThread ? 'hidden md:block' : 'block'
          }`}
        >
          {threads.map((thread) => {
            const seller = sellers.find((s) => s.id === thread.sellerId);
            if (!seller) return null;
            const lastMsg = thread.messages[thread.messages.length - 1];
            const isSelected = activeThread?.id === thread.id;

            return (
              <button
                key={thread.id}
                onClick={() => {
                  setSelectedThreadId(thread.id);
                  setMobileShowThread(true);
                }}
                className={`w-full p-4 text-left border-b border-white/10 flex items-center gap-3 transition-colors ${
                  isSelected ? 'bg-[#13252E]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: seller.avatarColor }}
                >
                  {seller.avatarInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {seller.name}
                    </span>
                    <span className="text-[11px] text-zinc-400 font-mono shrink-0">
                      {thread.lastMessageAt}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {lastMsg?.text || 'Sin mensajes'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Conversation */}
        {activeThread && activeSeller && (
          <div
            className={`md:col-span-7 lg:col-span-8 flex flex-col min-h-0 ${
              mobileShowThread ? 'flex' : 'hidden md:flex'
            }`}
          >
            {/* Thread Header */}
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#071014]/50 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-zinc-300 hover:bg-white/10"
                  aria-label="Volver a conversaciones"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: activeSeller.avatarColor }}
                >
                  {activeSeller.avatarInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    {activeSeller.name}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {activeThread.contextLabel
                      ? `${activeThread.contextLabel} · ${activeSeller.city}`
                      : `${activeSeller.city} · Respuesta demo automática`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onOpenSeller(activeSeller)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ver tienda</span>
                </button>
                {featuredProduct && (
                  <button
                    onClick={() =>
                      onBuyNow(
                        featuredProduct,
                        featuredProduct.variants[0] || 'Estándar',
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#071014] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Comprar
                  </button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeThread.messages.map((msg) => {
                const isBuyer = msg.sender === 'buyer';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isBuyer ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-snug ${
                        isBuyer
                          ? 'bg-[#10B981] text-[#071014] font-medium rounded-br-sm'
                          : 'bg-[#13252E] text-zinc-100 border border-white/10 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-zinc-500 mt-1 font-mono">
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3.5 border-t border-white/10 bg-[#071014]/60 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Escribe un mensaje a ${activeSeller.name}…`}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] flex items-center justify-center transition-colors"
                aria-label="Enviar mensaje"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
