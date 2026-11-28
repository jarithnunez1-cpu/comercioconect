import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Globe2,
  LogOut,
  MessageCircle,
  PackageCheck,
  Plus,
  ShoppingBag,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AppTab,
  DirectChatThread,
  EscrowOrder,
  EscrowServerConfig,
  FeedMode,
  LiveChatMessage,
  LiveSessionConfig,
  Product,
  ReelComment,
  Seller,
  UserAccount,
  UserRole,
  VideoReel,
  WalletState,
} from './types';
import {
  DEMO_PRODUCTS,
  DEMO_REELS,
  DEMO_SELLERS,
  INITIAL_CHAT_THREADS,
  INITIAL_LIVE_CHAT,
} from './data/demoData';
import {
  getExistingDemoKeypair,
  getOrCreateDemoKeypair,
  getPhantomProvider,
  shortAddress,
} from './lib/solana';
import { LATAM_CURRENCIES, type LatamCountryCode } from './lib/latamCurrency';
import { BrandMark } from './components/BrandMark';
import { AuthWelcomeModal } from './components/AuthWelcomeModal';
import { FeedView } from './components/FeedView';
import { LiveShoppingView } from './components/LiveShoppingView';
import { ExploreView } from './components/ExploreView';
import { ChatsView } from './components/ChatsView';
import { OrdersEscrowView } from './components/OrdersEscrowView';
import { WalletView } from './components/WalletView';
import { WalletModal } from './components/WalletModal';
import { SellActionModal } from './components/SellActionModal';
import { SellerProfileModal } from './components/SellerProfileModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CheckoutEscrowModal } from './components/CheckoutEscrowModal';

const USER_STORAGE_KEY = 'conect_comerce_user_v1';
const COUNTRY_STORAGE_KEY = 'conect_comerce_country_v1';

interface BootstrapPayload {
  users: UserAccount[];
  sellers: Seller[];
  products: Product[];
  reels: VideoReel[];
  followedSellers: Record<string, boolean>;
  likedReels: Record<string, boolean>;
  liveSession: LiveSessionConfig;
  liveMessages: LiveChatMessage[];
  chatThreads: DirectChatThread[];
  orders: EscrowOrder[];
  escrowConfig: EscrowServerConfig;
}

export default function App() {
  const [userAccount, setUserAccount] = useState<UserAccount | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(USER_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as UserAccount) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(() => !userAccount);
  const [existingUsers, setExistingUsers] = useState<UserAccount[]>([]);
  const [latamCountry, setLatamCountry] = useState<LatamCountryCode>(() => {
    if (typeof window === 'undefined') return 'BO';
    const saved = window.localStorage.getItem(COUNTRY_STORAGE_KEY) as LatamCountryCode | null;
    return saved && LATAM_CURRENCIES.some((c) => c.code === saved) ? saved : 'BO';
  });

  const handleChangeLatamCountry = (code: LatamCountryCode) => {
    setLatamCountry(code);
    window.localStorage.setItem(COUNTRY_STORAGE_KEY, code);
  };

  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [feedMode, setFeedMode] = useState<FeedMode>('para-ti');
  const [role, setRole] = useState<UserRole>(userAccount?.role || 'buyer');
  const [sellModalOpen, setSellModalOpen] = useState(false);

  const [sellers, setSellers] = useState<Seller[]>(DEMO_SELLERS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [reels, setReels] = useState<VideoReel[]>(DEMO_REELS);
  const [chatThreads, setChatThreads] = useState<DirectChatThread[]>(
    INITIAL_CHAT_THREADS,
  );
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  const [liveSession, setLiveSession] = useState<LiveSessionConfig>({
    sellerId: 'seller-joyas',
    productId: 'prod-anillo',
    title: 'Showroom Joyería Plata 925 y Bolivianita',
    isActive: true,
  });
  const [liveMessages, setLiveMessages] = useState<LiveChatMessage[]>(INITIAL_LIVE_CHAT);

  const [followedSellers, setFollowedSellers] = useState<Record<string, boolean>>({});
  const [likedReels, setLikedReels] = useState<Record<string, boolean>>({});
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelComment[]>>(() => {
    const initial: Record<string, ReelComment[]> = {};
    for (const r of DEMO_REELS) {
      initial[r.id] = r.comments;
    }
    return initial;
  });

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<{
    product: Product;
    variant: string;
  } | null>(null);

  const [escrowConfig, setEscrowConfig] = useState<EscrowServerConfig | null>(null);
  const [orders, setOrders] = useState<EscrowOrder[]>([]);

  const [wallet, setWallet] = useState<WalletState>(() => ({
    kind: null,
    publicKey: null,
    balanceSol: null,
    connecting: false,
    airdropping: false,
    error: null,
    phantomAvailable: false,
  }));

  const currentUserId = userAccount?.id || 'user-demo-sofia';

  const personalizedReels = useMemo(() => {
    if (!userAccount?.interests?.length) return reels;
    return [...reels].sort((a, b) => {
      const prodA = products.find((p) => p.id === a.productId);
      const prodB = products.find((p) => p.id === b.productId);
      const matchA = prodA && userAccount.interests.includes(prodA.category) ? 1 : 0;
      const matchB = prodB && userAccount.interests.includes(prodB.category) ? 1 : 0;
      return matchB - matchA;
    });
  }, [reels, products, userAccount]);

  const fetchBootstrap = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/bootstrap?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as BootstrapPayload;
      setExistingUsers(data.users || []);
      if (data.sellers?.length) setSellers(data.sellers);
      if (data.products?.length) setProducts(data.products);
      if (data.reels?.length) {
        setReels(data.reels);
        const mappedComments: Record<string, ReelComment[]> = {};
        for (const r of data.reels) {
          mappedComments[r.id] = r.comments || [];
        }
        setCommentsByReel(mappedComments);
      }
      setFollowedSellers(data.followedSellers || {});
      setLikedReels(data.likedReels || {});
      if (data.liveSession) setLiveSession(data.liveSession);
      if (data.liveMessages) setLiveMessages(data.liveMessages);
      if (data.chatThreads) setChatThreads(data.chatThreads);
      setOrders(data.orders || []);
      if (data.escrowConfig) setEscrowConfig(data.escrowConfig);
    } catch {
      // ignore offline transient error
    }
  }, []);

  const fetchEscrowInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/escrow/info');
      if (res.ok) {
        const data = (await res.json()) as EscrowServerConfig;
        setEscrowConfig(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = (await res.json()) as { orders: EscrowOrder[] };
        setOrders(data.orders || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchWalletBalance = useCallback(async (pubkey: string) => {
    try {
      const res = await fetch(`/api/wallet/balance/${pubkey}`);
      if (res.ok) {
        const data = (await res.json()) as { balanceSol: number };
        setWallet((prev) =>
          prev.publicKey === pubkey ? { ...prev, balanceSol: data.balanceSol } : prev,
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap(currentUserId);

    const phantom = getPhantomProvider();
    setWallet((prev) => ({ ...prev, phantomAvailable: !!phantom }));

    void getExistingDemoKeypair().then((existingBurner) => {
      if (existingBurner) {
        const pk = existingBurner.publicKey.toBase58();
        setWallet((prev) => ({
          ...prev,
          kind: 'demo-burner',
          publicKey: pk,
          phantomAvailable: !!phantom,
        }));
        void fetchWalletBalance(pk);
      }
    });
  }, [currentUserId, fetchBootstrap, fetchWalletBalance]);

  const ensureAutoWallet = async () => {
    if (wallet.publicKey) return;
    try {
      const kp = await getOrCreateDemoKeypair();
      const pubkey = kp.publicKey.toBase58();
      setWallet((prev) => ({
        ...prev,
        kind: 'demo-burner',
        publicKey: pubkey,
      }));
      void fetchWalletBalance(pubkey);
    } catch {
      // ignore
    }
  };

  const handleCompleteAuth = async (account: UserAccount) => {
    void ensureAutoWallet();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(account),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          user: UserAccount;
          followedSellers: Record<string, boolean>;
          likedReels: Record<string, boolean>;
          chatThreads: DirectChatThread[];
        };
        setUserAccount(json.user);
        setRole(json.user.role);
        setFollowedSellers(json.followedSellers || {});
        setLikedReels(json.likedReels || {});
        setChatThreads(json.chatThreads || INITIAL_CHAT_THREADS);
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(json.user));
        setAuthModalOpen(false);
        setActiveTab('feed');
        setFeedMode('para-ti');
        void fetchBootstrap(json.user.id);
        return;
      }
    } catch {
      // fallback below
    }
    setUserAccount(account);
    setRole(account.role);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(account));
    setAuthModalOpen(false);
    setActiveTab('feed');
    setFeedMode('para-ti');
  };

  const handleConnectPhantom = async () => {
    const phantom = getPhantomProvider();
    if (!phantom) {
      setWallet((prev) => ({
        ...prev,
        phantomAvailable: false,
        error:
          'No detectamos la extensión Phantom en este navegador. Puedes usar la Wallet Demo en Solana Devnet sin instalar nada.',
      }));
      return;
    }

    setWallet((prev) => ({ ...prev, connecting: true, error: null }));
    try {
      const resp = await phantom.connect();
      const pubkey = resp.publicKey.toBase58();
      setWallet((prev) => ({
        ...prev,
        kind: 'phantom',
        publicKey: pubkey,
        connecting: false,
        phantomAvailable: true,
      }));
      await fetchWalletBalance(pubkey);
    } catch (err) {
      setWallet((prev) => ({
        ...prev,
        connecting: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo autorizar la conexión con Phantom.',
      }));
    }
  };

  const handleConnectDemoBurner = async () => {
    setWallet((prev) => ({ ...prev, connecting: true, error: null }));
    try {
      const kp = await getOrCreateDemoKeypair();
      const pubkey = kp.publicKey.toBase58();
      setWallet((prev) => ({
        ...prev,
        kind: 'demo-burner',
        publicKey: pubkey,
        connecting: false,
      }));
      await fetchWalletBalance(pubkey);
    } catch (err) {
      setWallet((prev) => ({
        ...prev,
        connecting: false,
        error: err instanceof Error ? err.message : 'Error creando Wallet Demo.',
      }));
    }
  };

  const handleRequestAirdrop = async () => {
    if (!wallet.publicKey) return;
    setWallet((prev) => ({ ...prev, airdropping: true, error: null }));
    try {
      const res = await fetch('/api/wallet/airdrop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicKey: wallet.publicKey, amountSol: 1 }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        balanceSol?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'No se pudo completar el airdrop en Devnet.');
      }
      setWallet((prev) => ({
        ...prev,
        airdropping: false,
        balanceSol: json.balanceSol ?? prev.balanceSol,
      }));
    } catch (err) {
      setWallet((prev) => ({
        ...prev,
        airdropping: false,
        error: err instanceof Error ? err.message : String(err),
      }));
    }
  };

  const handleRefreshBalance = async () => {
    if (!wallet.publicKey) return;
    await fetchWalletBalance(wallet.publicKey);
  };

  const handleDisconnect = async () => {
    if (wallet.kind === 'phantom') {
      try {
        await getPhantomProvider()?.disconnect();
      } catch {
        // ignore
      }
    }
    setWallet((prev) => ({
      ...prev,
      kind: null,
      publicKey: null,
      balanceSol: null,
      error: null,
    }));
  };

  const handleToggleFollow = async (sellerId: string) => {
    const optimistic = !followedSellers[sellerId];
    setFollowedSellers((prev) => ({ ...prev, [sellerId]: optimistic }));
    try {
      const res = await fetch(`/api/sellers/${sellerId}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          followedSellers: Record<string, boolean>;
          followersCount: number;
        };
        setFollowedSellers(json.followedSellers);
        setSellers((prev) =>
          prev.map((s) =>
            s.id === sellerId ? { ...s, followersCount: json.followersCount } : s,
          ),
        );
      }
    } catch {
      // keep optimistic
    }
  };

  const handleToggleLike = async (reelId: string) => {
    const optimistic = !likedReels[reelId];
    setLikedReels((prev) => ({ ...prev, [reelId]: optimistic }));
    try {
      const res = await fetch(`/api/reels/${reelId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          likedReels: Record<string, boolean>;
          likesCount: number;
        };
        setLikedReels(json.likedReels);
        setReels((prev) =>
          prev.map((r) => (r.id === reelId ? { ...r, likesCount: json.likesCount } : r)),
        );
      }
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (reelId: string, text: string) => {
    try {
      const res = await fetch(`/api/reels/${reelId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: userAccount?.name || 'Invitado',
          authorHandle: userAccount?.handle || '@invitado',
          text,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { comments: ReelComment[] };
        setCommentsByReel((prev) => ({ ...prev, [reelId]: json.comments }));
        return;
      }
    } catch {
      // fallback below
    }
    const newComment: ReelComment = {
      id: `user-c-${Date.now()}`,
      authorName: userAccount?.name || 'Invitado',
      authorHandle: userAccount?.handle || '@invitado',
      text,
      timeAgo: 'Ahora',
      isDemo: false,
    };
    setCommentsByReel((prev) => ({
      ...prev,
      [reelId]: [...(prev[reelId] || []), newComment],
    }));
  };

  const handleStartChat = async (sellerId: string) => {
    setSelectedSeller(null);
    setSelectedProduct(null);
    try {
      const res = await fetch('/api/chats/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId, sellerId }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          thread: DirectChatThread;
          chatThreads: DirectChatThread[];
        };
        setChatThreads(json.chatThreads);
        setActiveThreadId(json.thread.id);
        setActiveTab('chats');
        return;
      }
    } catch {
      // fallback
    }
    setActiveTab('chats');
  };

  const handleSendDirectMessage = async (threadId: string, text: string) => {
    try {
      const res = await fetch(`/api/chats/${threadId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId, text }),
      });
      if (res.ok) {
        const json = (await res.json()) as { chatThreads: DirectChatThread[] };
        setChatThreads(json.chatThreads);
        return;
      }
    } catch {
      // ignore
    }
  };

  const handleCreateDemoProduct = async (input: {
    sellerId: string;
    title: string;
    category: string;
    priceBs: number;
    variant: string;
    description: string;
    imageUrl?: string;
    videoUrl?: string;
  }) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const json = (await res.json()) as { product: Product; reel: VideoReel };
      setProducts((prev) => [json.product, ...prev]);
      setReels((prev) => [json.reel, ...prev]);
      setCommentsByReel((prev) => ({ ...prev, [json.reel.id]: [] }));
      setActiveTab('feed');
      setFeedMode(input.videoUrl ? 'para-ti' : 'catalogo');
    }
  };

  const handleStartLiveRoom = async (config: {
    sellerId: string;
    productId: string;
    title: string;
  }) => {
    try {
      const res = await fetch('/api/live/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        const json = (await res.json()) as { liveSession: LiveSessionConfig };
        setLiveSession(json.liveSession);
      }
    } catch {
      // ignore
    }
    setActiveTab('feed');
    setFeedMode('en-vivo');
  };

  const handleSendLiveMessage = async (text: string) => {
    try {
      const res = await fetch('/api/live/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: userAccount?.name || 'Tú (Comprador)',
          text,
          isSeller: role === 'seller',
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { liveMessages: LiveChatMessage[] };
        setLiveMessages(json.liveMessages);
      }
    } catch {
      // ignore
    }
  };

  const handleOrderCreatedOrUpdated = (updated: EscrowOrder) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === updated.id);
      if (exists) {
        return prev.map((o) => (o.id === updated.id ? updated : o));
      }
      return [updated, ...prev];
    });
    void fetchEscrowInfo();
    if (wallet.publicKey) {
      void fetchWalletBalance(wallet.publicKey);
    }
  };

  const startCheckout = (product: Product, variant: string) => {
    setSelectedProduct(null);
    setSelectedSeller(null);
    setCheckoutTarget({ product, variant });
  };

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'FUNDS_RELEASED' && o.status !== 'REFUNDED',
  ).length;
  const subscribedCount = Object.values(followedSellers).filter(Boolean).length;

  const liveSeller =
    sellers.find((s) => s.id === liveSession.sellerId) || sellers[0];
  const liveProduct =
    products.find((p) => p.id === liveSession.productId) || products[0];

  return (
    <div className="min-h-dvh bg-[#071014] text-[#F4F4F5] flex flex-col lg:flex-row">
      {/* Mobile Compact Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-3.5 bg-[#071014]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2">
        <button
          onClick={() => {
            setActiveTab('feed');
            setFeedMode('para-ti');
          }}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-6 h-6" />
          <span className="font-display text-base font-bold tracking-tight text-white">
            Comercio Conect
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="País y moneda LATAM"
            value={latamCountry}
            onChange={(e) => handleChangeLatamCountry(e.target.value as LatamCountryCode)}
            className="min-h-[34px] px-2 py-1 rounded-lg bg-[#0D1B22] border border-white/15 text-[11px] font-semibold text-white focus:outline-none"
          >
            {LATAM_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} · {c.symbol}
              </option>
            ))}
          </select>

          <button
            onClick={() => setWalletModalOpen(true)}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1B22] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wallet className="w-3.5 h-3.5 text-[#10B981]" />
            {wallet.publicKey ? (
              <span className="font-mono tabular-nums">
                {wallet.balanceSol !== null
                  ? `${wallet.balanceSol.toFixed(2)} SOL`
                  : shortAddress(wallet.publicKey, 3)}
              </span>
            ) : (
              <span>SOL</span>
            )}
          </button>

          <button
            onClick={() => setAuthModalOpen(true)}
            className="w-8 h-8 rounded-full bg-[#10B981]/20 border border-[#10B981]/50 text-[#10B981] text-xs font-bold flex items-center justify-center shrink-0"
            aria-label="Perfil de usuario"
          >
            {userAccount?.avatarInitials || <User className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:justify-between border-r border-white/10 bg-[#071014] p-5 h-dvh sticky top-0 shrink-0">
        <div className="space-y-6">
          <div className="px-1 pt-1">
            <button
              onClick={() => {
                setActiveTab('feed');
                setFeedMode('para-ti');
              }}
              className="flex items-center gap-2.5 text-left"
            >
              <BrandMark className="w-8 h-8 shrink-0" />
              <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
                Comercio Conect
              </span>
            </button>
            <p className="text-[11px] text-zinc-400 mt-1.5 pl-0.5">
              Social Commerce · Escrow Solana Devnet
            </p>
          </div>

          <nav className="space-y-1.5" aria-label="Navegación principal">
            <button
              onClick={() => {
                setActiveTab('feed');
                if (feedMode === 'catalogo') setFeedMode('para-ti');
              }}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'feed' && feedMode !== 'catalogo'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Compass
                  className={`w-5 h-5 ${
                    activeTab === 'feed' && feedMode !== 'catalogo'
                      ? 'text-[#10B981]'
                      : 'text-zinc-400'
                  }`}
                />
                Feed y Suscripciones
              </span>
              {subscribedCount > 0 && (
                <span className="font-mono text-xs text-[#10B981] tabular-nums">
                  {subscribedCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('feed');
                setFeedMode('catalogo');
              }}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'feed' && feedMode === 'catalogo'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <ShoppingBag
                  className={`w-5 h-5 ${
                    activeTab === 'feed' && feedMode === 'catalogo'
                      ? 'text-[#10B981]'
                      : 'text-zinc-400'
                  }`}
                />
                Otros Productos
              </span>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {products.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('chats')}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'chats'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <MessageCircle
                  className={`w-5 h-5 ${
                    activeTab === 'chats' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Chats
              </span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <PackageCheck
                  className={`w-5 h-5 ${
                    activeTab === 'orders' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Pedidos
              </span>
              {activeOrdersCount > 0 && (
                <span className="font-mono text-xs text-[#10B981] tabular-nums">
                  {activeOrdersCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('wallet')}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'wallet'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Wallet
                  className={`w-5 h-5 ${
                    activeTab === 'wallet' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Wallet
              </span>
            </button>

            <div className="pt-2">
              <button
                onClick={() => setSellModalOpen(true)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Vender
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom LATAM Currency, Wallet & Active User Account */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="px-3 py-2 rounded-xl bg-[#0D1B22] border border-white/10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
              <Globe2 className="w-3.5 h-3.5 text-[#10B981]" />
              Moneda LATAM
            </span>
            <select
              aria-label="Seleccionar país y moneda LATAM"
              value={latamCountry}
              onChange={(e) => handleChangeLatamCountry(e.target.value as LatamCountryCode)}
              className="bg-[#071014] border border-white/15 rounded-lg px-2 py-1 text-[11px] font-semibold text-white focus:outline-none focus:border-[#10B981]"
            >
              {LATAM_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.country} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setWalletModalOpen(true)}
            className="w-full p-3 rounded-xl bg-[#0D1B22] hover:bg-white/[0.05] border border-white/10 text-left space-y-1 transition-colors"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#10B981]" />
                {wallet.publicKey ? 'Solana Devnet' : 'Conectar Solana'}
              </span>
              <span className="text-[11px] text-zinc-400">
                {wallet.kind === 'phantom'
                  ? 'Phantom'
                  : wallet.kind === 'demo-burner'
                    ? 'Demo'
                    : 'Devnet'}
              </span>
            </div>
            {wallet.publicKey ? (
              <div className="flex items-baseline justify-between pt-0.5">
                <span className="font-mono text-[11px] text-zinc-400">
                  {shortAddress(wallet.publicKey, 4)}
                </span>
                <span className="font-mono text-xs font-semibold text-[#10B981] tabular-nums">
                  {wallet.balanceSol !== null ? `${wallet.balanceSol.toFixed(3)} SOL` : '…'}
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-zinc-400">
                Phantom o Wallet Demo de prueba
              </div>
            )}
          </button>

          <button
            onClick={() => setAuthModalOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl hover:bg-white/[0.04] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 flex items-center justify-center text-xs font-bold text-[#10B981] shrink-0">
                {userAccount?.avatarInitials || <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {userAccount?.name || 'Iniciar sesión'}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {userAccount?.handle || '@invitado'} ·{' '}
                  {role === 'buyer' ? 'Comprador' : 'Vendedor'}
                </div>
              </div>
            </div>
            <LogOut className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <main className="flex-1 min-w-0">
        {activeTab === 'feed' && feedMode === 'en-vivo' && (
          <LiveShoppingView
            seller={liveSeller}
            pinnedProduct={liveProduct}
            liveTitle={liveSession.title}
            initialMessages={liveMessages}
            latamCountry={latamCountry}
            isFollowing={!!followedSellers[liveSeller.id]}
            onToggleFollow={handleToggleFollow}
            onSendLiveMessage={handleSendLiveMessage}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onOpenProduct={(p) => setSelectedProduct(p)}
            onBuyNow={startCheckout}
            onCloseLive={() => setFeedMode('para-ti')}
          />
        )}

        {activeTab === 'feed' && feedMode === 'catalogo' && (
          <ExploreView
            sellers={sellers}
            products={products}
            latamCountry={latamCountry}
            followedSellers={followedSellers}
            onToggleFollow={handleToggleFollow}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onOpenProduct={(p) => setSelectedProduct(p)}
            onBuyNow={startCheckout}
            onBackToFeed={() => setFeedMode('para-ti')}
          />
        )}

        {activeTab === 'feed' &&
          (feedMode === 'para-ti' ||
            feedMode === 'siguiendo' ||
            feedMode === 'cerca-de-mi') && (
            <FeedView
              reels={personalizedReels}
              sellers={sellers}
              products={products}
              feedMode={feedMode}
              latamCountry={latamCountry}
              onChangeFeedMode={setFeedMode}
              followedSellers={followedSellers}
              likedReels={likedReels}
              commentsByReel={commentsByReel}
              onToggleFollow={handleToggleFollow}
              onToggleLike={handleToggleLike}
              onAddComment={handleAddComment}
              onOpenSeller={(s) => setSelectedSeller(s)}
              onOpenProduct={(p) => setSelectedProduct(p)}
              onBuyNow={startCheckout}
            />
          )}

        {activeTab === 'chats' && (
          <ChatsView
            threads={chatThreads}
            sellers={sellers}
            products={products}
            activeThreadId={activeThreadId}
            onSendMessage={(id, txt) => void handleSendDirectMessage(id, txt)}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onBuyNow={startCheckout}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersEscrowView
            orders={orders}
            role={role}
            latamCountry={latamCountry}
            wallet={wallet}
            onChangeRole={setRole}
            escrowConfig={escrowConfig}
            onOrderUpdated={handleOrderCreatedOrUpdated}
            onRefreshOrders={fetchOrders}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            wallet={wallet}
            escrowConfig={escrowConfig}
            orders={orders}
            onConnectPhantom={handleConnectPhantom}
            onConnectDemoBurner={handleConnectDemoBurner}
            onRequestAirdrop={handleRequestAirdrop}
            onRefreshBalance={handleRefreshBalance}
            onRefreshEscrow={fetchEscrowInfo}
            onDisconnect={handleDisconnect}
            onGoToOrders={() => setActiveTab('orders')}
          />
        )}
      </main>

      {/* Mobile Fixed 5-Tab Bottom Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[64px] bg-[#0D1B22]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
        aria-label="Navegación móvil"
      >
        <button
          onClick={() => setActiveTab('feed')}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <Compass
            className={`w-5 h-5 ${
              activeTab === 'feed' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'feed' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Explorar
          </span>
        </button>

        <button
          onClick={() => setActiveTab('chats')}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <MessageCircle
            className={`w-5 h-5 ${
              activeTab === 'chats' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'chats' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Chats
          </span>
        </button>

        <div className="flex flex-col items-center justify-center -mt-4">
          <button
            onClick={() => setSellModalOpen(true)}
            className="w-12 h-12 rounded-full bg-[#10B981] hover:bg-[#059669] text-white shadow-lg shadow-[#10B981]/30 flex items-center justify-center border-4 border-[#071014] transition-transform active:scale-95"
            aria-label="Vender"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
          <span className="text-[10px] font-semibold text-zinc-200 mt-0.5 whitespace-nowrap">
            Vender
          </span>
        </div>

        <button
          onClick={() => setActiveTab('orders')}
          className="h-full flex flex-col items-center justify-center gap-0.5 relative"
        >
          <PackageCheck
            className={`w-5 h-5 ${
              activeTab === 'orders' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'orders' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Pedidos
          </span>
          {activeOrdersCount > 0 && (
            <span className="absolute top-1.5 right-3 text-[10px] font-mono font-bold text-[#10B981]">
              {activeOrdersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('wallet')}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <Wallet
            className={`w-5 h-5 ${
              activeTab === 'wallet' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'wallet' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Wallet
          </span>
        </button>
      </nav>

      {/* Account Sign-In / Onboarding Screen */}
      <AuthWelcomeModal
        isOpen={authModalOpen}
        canDismiss={!!userAccount}
        initialAccount={userAccount}
        existingUsers={existingUsers}
        onCompleteAuth={handleCompleteAuth}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Modals */}
      <SellActionModal
        isOpen={sellModalOpen}
        sellers={sellers}
        products={products}
        onClose={() => setSellModalOpen(false)}
        onStartLiveRoom={handleStartLiveRoom}
        onCreateDemoProduct={handleCreateDemoProduct}
        onQuickEscrowOffer={(p) =>
          startCheckout(p, p.variants[0] || 'Estándar')
        }
      />

      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        wallet={wallet}
        onConnectPhantom={handleConnectPhantom}
        onConnectDemoBurner={handleConnectDemoBurner}
        onRequestAirdrop={handleRequestAirdrop}
        onRefreshBalance={handleRefreshBalance}
        onDisconnect={handleDisconnect}
      />

      <SellerProfileModal
        seller={
          selectedSeller
            ? {
                ...selectedSeller,
                devnetPubkey:
                  escrowConfig?.sellerPubkeys[selectedSeller.id] ||
                  selectedSeller.devnetPubkey,
              }
            : null
        }
        products={products}
        latamCountry={latamCountry}
        isFollowing={selectedSeller ? !!followedSellers[selectedSeller.id] : false}
        onToggleFollow={handleToggleFollow}
        onStartChat={(sellerId) => void handleStartChat(sellerId)}
        onSelectProduct={(p) => {
          setSelectedSeller(null);
          setSelectedProduct(p);
        }}
        onClose={() => setSelectedSeller(null)}
      />

      <ProductDetailModal
        product={selectedProduct}
        seller={
          selectedProduct
            ? sellers.find((s) => s.id === selectedProduct.sellerId) || null
            : null
        }
        relatedProducts={products}
        latamCountry={latamCountry}
        onClose={() => setSelectedProduct(null)}
        onOpenSeller={(s) => {
          setSelectedProduct(null);
          setSelectedSeller(s);
        }}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onStartCheckout={startCheckout}
      />

      <CheckoutEscrowModal
        isOpen={!!checkoutTarget}
        product={checkoutTarget?.product || null}
        seller={
          checkoutTarget
            ? sellers.find((s) => s.id === checkoutTarget.product.sellerId) || null
            : null
        }
        initialVariant={checkoutTarget?.variant || ''}
        buyerName={userAccount?.name || 'Comprador Demo'}
        latamCountry={latamCountry}
        onChangeLatamCountry={handleChangeLatamCountry}
        wallet={wallet}
        escrowConfig={escrowConfig}
        onClose={() => setCheckoutTarget(null)}
        onConnectPhantom={handleConnectPhantom}
        onConnectDemoBurner={handleConnectDemoBurner}
        onRequestAirdrop={handleRequestAirdrop}
        onRefreshBalance={handleRefreshBalance}
        onOrderCreatedOrUpdated={handleOrderCreatedOrUpdated}
        onGoToOrders={() => setActiveTab('orders')}
      />
    </div>
  );
}
