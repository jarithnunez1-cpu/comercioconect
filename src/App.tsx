import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Compass,
  Globe2,
  Home,
  MessageCircle,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AppNotification,
  AppTab,
  AuditLogEntry,
  CartItem,
  DirectChatThread,
  EscrowOrder,
  EscrowServerConfig,
  FeedMode,
  LiveChatMessage,
  LiveSessionConfig,
  ModerationReport,
  PlatformSettings,
  Product,
  ProductReview,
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
import { ExploreView } from './components/ExploreView';
import { ShoppingView } from './components/ShoppingView';
import { LiveShoppingView } from './components/LiveShoppingView';
import { ChatsView } from './components/ChatsView';
import { OrdersEscrowView } from './components/OrdersEscrowView';
import { WalletView } from './components/WalletView';
import { ProfileWorkspaceView } from './components/ProfileWorkspaceView';
import { WalletModal } from './components/WalletModal';
import { SellActionModal } from './components/SellActionModal';
import { SellerProfileModal } from './components/SellerProfileModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CheckoutEscrowModal } from './components/CheckoutEscrowModal';
import { CartDrawerModal } from './components/CartDrawerModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';

const USER_STORAGE_KEY = 'conect_comerce_user_v1';
const COUNTRY_STORAGE_KEY = 'conect_comerce_country_v1';
const CART_STORAGE_KEY = 'conect_comerce_cart_v1';

interface BootstrapPayload {
  users: UserAccount[];
  sellers: Seller[];
  products: Product[];
  reels: VideoReel[];
  followedSellers: Record<string, boolean>;
  likedReels: Record<string, boolean>;
  savedProducts?: Record<string, boolean>;
  reviews?: ProductReview[];
  notifications?: AppNotification[];
  reports?: ModerationReport[];
  auditLogs?: AuditLogEntry[];
  platformSettings?: PlatformSettings;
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
  const [profileInitialWorkspace, setProfileInitialWorkspace] = useState<UserRole | undefined>(
    undefined,
  );
  const [shoppingSearch, setShoppingSearch] = useState('');

  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [sellers, setSellers] = useState<Seller[]>(DEMO_SELLERS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [reels, setReels] = useState<VideoReel[]>(DEMO_REELS);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    escrowFeePercent: 2.5,
    confirmationWindowHours: 72,
    requireDeliveryEvidence: true,
  });

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 2600);
  };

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
  const [savedProducts, setSavedProducts] = useState<Record<string, boolean>>({});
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
    quantity?: number;
    cartItemId?: string;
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
    const visibleReels = reels.filter((r) => !r.isHidden);
    if (!userAccount?.interests?.length) return visibleReels;
    return [...visibleReels].sort((a, b) => {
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
      setSavedProducts(data.savedProducts || {});
      if (data.reviews) setReviews(data.reviews);
      if (data.notifications) setNotifications(data.notifications);
      if (data.reports) setReports(data.reports);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      if (data.platformSettings) setPlatformSettings(data.platformSettings);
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
          savedProducts?: Record<string, boolean>;
          notifications?: AppNotification[];
          chatThreads: DirectChatThread[];
        };
        setUserAccount(json.user);
        setRole(json.user.role);
        setFollowedSellers(json.followedSellers || {});
        setLikedReels(json.likedReels || {});
        if (json.savedProducts) setSavedProducts(json.savedProducts);
        if (json.notifications) setNotifications(json.notifications);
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

  const handleToggleSaveProduct = async (productId: string) => {
    const optimistic = !savedProducts[productId];
    setSavedProducts((prev) => ({ ...prev, [productId]: optimistic }));
    showToast(optimistic ? 'Producto guardado en tu perfil' : 'Eliminado de guardados');
    try {
      const res = await fetch(`/api/products/${productId}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          savedProducts: Record<string, boolean>;
        };
        setSavedProducts(json.savedProducts);
      }
    } catch {
      // ignore
    }
  };

  const handleAddToCart = (product: Product, variant: string) => {
    if (product.stock <= 0) {
      showToast('Este producto no tiene stock disponible');
      return;
    }
    const chosenVariant = variant || product.variants[0] || 'Estándar';
    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.variant === chosenVariant,
      );
      if (existing) {
        return prev.map((item) =>
          item.id === existing.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
            : item,
        );
      }
      return [
        ...prev,
        {
          id: `cart-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          productId: product.id,
          sellerId: product.sellerId,
          variant: chosenVariant,
          quantity: 1,
        },
      ];
    });
    showToast(`Agregado al carrito: ${product.title}`);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== itemId) return item;
          const prod = products.find((p) => p.id === item.productId);
          const maxStock = prod?.stock ?? 99;
          const nextQty = Math.min(maxStock, item.quantity + delta);
          return nextQty <= 0 ? null : { ...item, quantity: nextQty };
        })
        .filter(Boolean) as CartItem[],
    );
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== itemId));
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

  const handleStartChat = async (sellerId: string, contextLabel?: string) => {
    setSelectedSeller(null);
    setSelectedProduct(null);
    try {
      const res = await fetch('/api/chats/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId, sellerId, contextLabel }),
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
      if (input.videoUrl) {
        setActiveTab('feed');
        setFeedMode('para-ti');
      } else {
        setActiveTab('shopping');
      }
    }
  };

  const handleUpdateProduct = async (
    productId: string,
    patch: { priceBs?: number; stock?: number; isActive?: boolean },
  ) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...patch, actor: userAccount?.name || 'Vendedor' }),
    });
    if (res.ok) {
      const json = (await res.json()) as { product: Product; auditLogs: AuditLogEntry[] };
      setProducts((prev) =>
        prev.map((p) => (p.id === json.product.id ? json.product : p)),
      );
      if (json.auditLogs) setAuditLogs(json.auditLogs);
    }
  };

  const handleReportItem = async (
    targetType: 'product' | 'reel' | 'seller',
    targetId: string,
    targetTitle: string,
    reason: string,
  ) => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType,
        targetId,
        targetTitle,
        reason,
        reporterHandle: userAccount?.handle || '@comprador',
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { reports: ModerationReport[] };
      setReports(json.reports);
      showToast('Reporte enviado al panel de moderación');
    }
  };

  const handleResolveDispute = async (
    orderId: string,
    decision: 'release' | 'refund',
    resolutionNote: string,
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision,
        resolutionNote,
        actor: userAccount?.name || 'Administrador',
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        order: EscrowOrder;
        auditLogs: AuditLogEntry[];
      };
      handleOrderCreatedOrUpdated(json.order);
      if (json.auditLogs) setAuditLogs(json.auditLogs);
    }
  };

  const handleModerateReport = async (
    reportId: string,
    status: 'resolved' | 'dismissed',
    hideContent?: boolean,
  ) => {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        hideContent,
        actor: userAccount?.name || 'Administrador',
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        reports: ModerationReport[];
        products: Product[];
        reels: VideoReel[];
        auditLogs: AuditLogEntry[];
      };
      setReports(json.reports);
      setProducts(json.products);
      setReels(json.reels);
      setAuditLogs(json.auditLogs);
    }
  };

  const handleToggleSuspendSeller = async (sellerId: string) => {
    const res = await fetch(`/api/admin/sellers/${sellerId}/toggle-suspend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: userAccount?.name || 'Administrador' }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        sellers: Seller[];
        auditLogs: AuditLogEntry[];
      };
      setSellers(json.sellers);
      setAuditLogs(json.auditLogs);
    }
  };

  const handleSavePlatformSettings = async (settings: PlatformSettings) => {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...settings,
        actor: userAccount?.name || 'Administrador',
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        platformSettings: PlatformSettings;
        auditLogs: AuditLogEntry[];
      };
      setPlatformSettings(json.platformSettings);
      setAuditLogs(json.auditLogs);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
    } catch {
      // ignore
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
    void fetchBootstrap(currentUserId);
    if (wallet.publicKey) {
      void fetchWalletBalance(wallet.publicKey);
    }
  };

  const startCheckout = (
    product: Product,
    variant: string,
    quantity = 1,
    cartItemId?: string,
  ) => {
    setSelectedProduct(null);
    setSelectedSeller(null);
    setCartOpen(false);
    setCheckoutTarget({ product, variant, quantity, cartItemId });
  };

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'FUNDS_RELEASED' && o.status !== 'REFUNDED',
  ).length;
  const cartItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const subscribedCount = Object.values(followedSellers).filter(Boolean).length;

  const liveSeller =
    sellers.find((s) => s.id === liveSession.sellerId) || sellers[0];
  const liveProduct =
    products.find((p) => p.id === liveSession.productId) || products[0];

  return (
    <div className="min-h-dvh bg-[#071014] text-[#F4F4F5] flex flex-col lg:flex-row">
      {/* Mobile Compact Top Header (Logo, Search -> Shopping, Cart, Notifications, Profile) */}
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
          <button
            onClick={() => setActiveTab('shopping')}
            className="min-h-[34px] min-w-[34px] rounded-lg bg-[#0D1B22] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
            aria-label="Buscar en Shopping"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCartOpen(true)}
            className="relative min-h-[34px] min-w-[34px] rounded-lg bg-[#0D1B22] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
            aria-label="Abrir carrito"
          >
            <ShoppingCart className="w-4 h-4" />
            {cartItemsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#10B981] text-[#071014] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartItemsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setNotificationsOpen(true)}
            className="relative min-h-[34px] min-w-[34px] rounded-lg bg-[#0D1B22] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
            aria-label="Abrir notificaciones"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#071014] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setProfileInitialWorkspace(undefined);
              setActiveTab('profile');
            }}
            className="w-8 h-8 rounded-full bg-[#10B981]/20 border border-[#10B981]/50 text-[#10B981] text-xs font-bold flex items-center justify-center shrink-0"
            aria-label="Ir a perfil"
          >
            {userAccount?.avatarInitials || <User className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Desktop Left Navigation Rail (Master Architecture Section 3: 5 main tabs + quick tools) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:justify-between border-r border-white/10 bg-[#071014] p-5 h-dvh sticky top-0 shrink-0 overflow-y-auto">
        <div className="space-y-5">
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
              Descubre. Conecta. Compra.
            </p>
          </div>

          <nav className="space-y-1" aria-label="Navegación principal">
            <button
              onClick={() => {
                setActiveTab('feed');
                setFeedMode('para-ti');
              }}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'feed'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Home
                  className={`w-5 h-5 ${
                    activeTab === 'feed' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Inicio / Feed
              </span>
              {subscribedCount > 0 && (
                <span className="font-mono text-xs text-[#10B981] tabular-nums">
                  {subscribedCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('explore')}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'explore'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Compass
                  className={`w-5 h-5 ${
                    activeTab === 'explore' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Explorar
              </span>
            </button>

            <button
              onClick={() => setActiveTab('shopping')}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'shopping'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <ShoppingBag
                  className={`w-5 h-5 ${
                    activeTab === 'shopping' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Shopping
              </span>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {products.filter((p) => p.isActive !== false).length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('chats')}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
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
                Mensajes
              </span>
            </button>

            <button
              onClick={() => {
                setProfileInitialWorkspace(undefined);
                setActiveTab('profile');
              }}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-[#0D1B22] text-white border border-white/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-3">
                <User
                  className={`w-5 h-5 ${
                    activeTab === 'profile' ? 'text-[#10B981]' : 'text-zinc-400'
                  }`}
                />
                Perfil y Paneles
              </span>
            </button>

            <div className="pt-2 mt-2 border-t border-white/10 space-y-1">
              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full min-h-[40px] px-3.5 py-1.5 rounded-xl flex items-center justify-between text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'orders'
                    ? 'bg-[#0D1B22] text-white border border-white/15'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <PackageCheck
                    className={`w-4 h-4 ${
                      activeTab === 'orders' ? 'text-[#10B981]' : 'text-zinc-400'
                    }`}
                  />
                  Pedidos y Escrow
                </span>
                {activeOrdersCount > 0 && (
                  <span className="font-mono text-xs text-[#10B981] tabular-nums">
                    {activeOrdersCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('wallet')}
                className={`w-full min-h-[40px] px-3.5 py-1.5 rounded-xl flex items-center justify-between text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'wallet'
                    ? 'bg-[#0D1B22] text-white border border-white/15'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Wallet
                    className={`w-4 h-4 ${
                      activeTab === 'wallet' ? 'text-[#10B981]' : 'text-zinc-400'
                    }`}
                  />
                  Wallet Devnet
                </span>
              </button>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={() => setCartOpen(true)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#0D1B22] border border-white/10 hover:border-white/25 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Carrito</span>
                  {cartItemsCount > 0 && (
                    <span className="font-mono text-[#10B981] tabular-nums">
                      ({cartItemsCount})
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setNotificationsOpen(true)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#0D1B22] border border-white/10 hover:border-white/25 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  <span>Avisos</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="font-mono text-amber-300 tabular-nums">
                      ({unreadNotificationsCount})
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSellModalOpen(true)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#071014] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Publicar / Live
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom LATAM Currency & Wallet */}
        <div className="space-y-2.5 pt-4 border-t border-white/10">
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
            onBuyNow={(p, v) => startCheckout(p, v)}
            onCloseLive={() => setFeedMode('para-ti')}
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
              onOpenShopping={() => setActiveTab('shopping')}
              followedSellers={followedSellers}
              likedReels={likedReels}
              savedProducts={savedProducts}
              commentsByReel={commentsByReel}
              onToggleFollow={handleToggleFollow}
              onToggleLike={handleToggleLike}
              onToggleSaveProduct={handleToggleSaveProduct}
              onAddToCart={handleAddToCart}
              onAddComment={handleAddComment}
              onOpenSeller={(s) => setSelectedSeller(s)}
              onOpenProduct={(p) => setSelectedProduct(p)}
              onBuyNow={(p, v) => startCheckout(p, v)}
            />
          )}

        {activeTab === 'explore' && (
          <ExploreView
            sellers={sellers}
            products={products}
            reels={reels.filter((r) => !r.isHidden)}
            liveSession={liveSession}
            latamCountry={latamCountry}
            followedSellers={followedSellers}
            onToggleFollow={handleToggleFollow}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onOpenProduct={(p) => setSelectedProduct(p)}
            onOpenLive={() => {
              setActiveTab('feed');
              setFeedMode('en-vivo');
            }}
            onOpenShopping={(cat) => {
              setShoppingSearch(cat && cat !== 'Todos' ? cat : '');
              setActiveTab('shopping');
            }}
            onAddToCart={handleAddToCart}
            onBuyNow={(p, v) => startCheckout(p, v)}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingView
            products={products}
            sellers={sellers}
            reviews={reviews}
            savedProducts={savedProducts}
            latamCountry={latamCountry}
            initialSearch={shoppingSearch}
            onToggleSaveProduct={handleToggleSaveProduct}
            onOpenProduct={(p) => setSelectedProduct(p)}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onAddToCart={handleAddToCart}
            onBuyNow={(p, v) => startCheckout(p, v)}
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
            onBuyNow={(p, v) => startCheckout(p, v)}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersEscrowView
            orders={orders}
            role={role}
            buyerName={userAccount?.name || 'Comprador Demo'}
            buyerHandle={userAccount?.handle || '@comprador'}
            latamCountry={latamCountry}
            wallet={wallet}
            onChangeRole={setRole}
            escrowConfig={escrowConfig}
            onOrderUpdated={handleOrderCreatedOrUpdated}
            onRefreshOrders={fetchOrders}
            onReviewSubmitted={(nextReviews, nextSellers) => {
              setReviews(nextReviews);
              if (nextSellers.length) setSellers(nextSellers);
            }}
            onAuditLogsUpdated={setAuditLogs}
            onOpenAdminPanel={() => {
              setProfileInitialWorkspace('admin');
              setRole('admin');
              setActiveTab('profile');
            }}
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
            onDisconnect={handleDisconnect}
            onGoToOrders={() => setActiveTab('orders')}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileWorkspaceView
            userAccount={userAccount}
            role={role}
            initialWorkspace={profileInitialWorkspace}
            latamCountry={latamCountry}
            wallet={wallet}
            orders={orders}
            products={products}
            sellers={sellers}
            reels={reels}
            followedSellers={followedSellers}
            savedProducts={savedProducts}
            reports={reports}
            auditLogs={auditLogs}
            platformSettings={platformSettings}
            onChangeRole={setRole}
            onChangeLatamCountry={handleChangeLatamCountry}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onOpenOrders={() => setActiveTab('orders')}
            onOpenWallet={() => setActiveTab('wallet')}
            onOpenChats={() => setActiveTab('chats')}
            onOpenProduct={(p) => setSelectedProduct(p)}
            onOpenSeller={(s) => setSelectedSeller(s)}
            onOpenSellModal={() => setSellModalOpen(true)}
            onUpdateProduct={handleUpdateProduct}
            onResolveDispute={handleResolveDispute}
            onModerateReport={handleModerateReport}
            onToggleSuspendSeller={handleToggleSuspendSeller}
            onSavePlatformSettings={handleSavePlatformSettings}
          />
        )}
      </main>

      {/* Mobile Fixed 5-Tab Bottom Bar per Section 3: Inicio, Explorar, Shopping, Mensajes, Perfil */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[64px] bg-[#0D1B22]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
        aria-label="Navegación móvil"
      >
        <button
          onClick={() => {
            setActiveTab('feed');
            if (feedMode === 'en-vivo') setFeedMode('para-ti');
          }}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <Home
            className={`w-5 h-5 ${
              activeTab === 'feed' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'feed' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Inicio
          </span>
        </button>

        <button
          onClick={() => setActiveTab('explore')}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <Compass
            className={`w-5 h-5 ${
              activeTab === 'explore' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'explore' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Explorar
          </span>
        </button>

        <button
          onClick={() => setActiveTab('shopping')}
          className="h-full flex flex-col items-center justify-center gap-0.5"
        >
          <ShoppingBag
            className={`w-5 h-5 ${
              activeTab === 'shopping' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'shopping' ? 'text-[#10B981]' : 'text-zinc-400'
            }`}
          >
            Shopping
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
            Mensajes
          </span>
        </button>

        <button
          onClick={() => {
            setProfileInitialWorkspace(undefined);
            setActiveTab('profile');
          }}
          className="h-full flex flex-col items-center justify-center gap-0.5 relative"
        >
          <User
            className={`w-5 h-5 ${
              activeTab === 'profile' || activeTab === 'orders' || activeTab === 'wallet'
                ? 'text-[#10B981]'
                : 'text-zinc-400'
            }`}
          />
          <span
            className={`text-[10px] font-medium whitespace-nowrap ${
              activeTab === 'profile' || activeTab === 'orders' || activeTab === 'wallet'
                ? 'text-[#10B981]'
                : 'text-zinc-400'
            }`}
          >
            Perfil
          </span>
          {activeOrdersCount > 0 && (
            <span className="absolute top-1.5 right-3 text-[10px] font-mono font-bold text-[#10B981]">
              {activeOrdersCount}
            </span>
          )}
        </button>
      </nav>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-xl bg-[#0D1B22] border border-[#10B981]/40 text-xs font-semibold text-white shadow-2xl">
          {toastMessage}
        </div>
      )}

      {/* Account Sign-In / Onboarding Screen */}
      <AuthWelcomeModal
        isOpen={authModalOpen}
        canDismiss={!!userAccount}
        initialAccount={userAccount}
        existingUsers={existingUsers}
        onCompleteAuth={handleCompleteAuth}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Modals & Drawers */}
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

      <CartDrawerModal
        isOpen={cartOpen}
        items={cartItems}
        products={products}
        sellers={sellers}
        latamCountry={latamCountry}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckoutItem={(product, variant, qty, cartItemId) =>
          startCheckout(product, variant, qty, cartItemId)
        }
      />

      <NotificationsDrawer
        isOpen={notificationsOpen}
        notifications={notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() => void handleMarkAllNotificationsRead()}
        onNavigateTab={(tab) => setActiveTab(tab)}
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
        onReportSeller={(seller, reason) =>
          handleReportItem('seller', seller.id, seller.name, reason)
        }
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
        reviews={reviews}
        isSaved={selectedProduct ? !!savedProducts[selectedProduct.id] : false}
        latamCountry={latamCountry}
        onClose={() => setSelectedProduct(null)}
        onOpenSeller={(s) => {
          setSelectedProduct(null);
          setSelectedSeller(s);
        }}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onToggleSave={(id) => void handleToggleSaveProduct(id)}
        onAskSeller={(sellerId, title) =>
          void handleStartChat(sellerId, `Consulta: ${title}`)
        }
        onReportProduct={(product, reason) =>
          handleReportItem('product', product.id, product.title, reason)
        }
        onAddToCart={handleAddToCart}
        onStartCheckout={(p, v) => startCheckout(p, v)}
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
        initialQuantity={checkoutTarget?.quantity || 1}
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
        onOrderCompleted={() => {
          if (checkoutTarget?.cartItemId) {
            handleRemoveCartItem(checkoutTarget.cartItemId);
          }
        }}
        onGoToOrders={() => setActiveTab('orders')}
      />
    </div>
  );
}
