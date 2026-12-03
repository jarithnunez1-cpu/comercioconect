export type AppTab =
  | 'feed'
  | 'explore'
  | 'shopping'
  | 'chats'
  | 'orders'
  | 'wallet'
  | 'profile';

export type FeedMode = 'siguiendo' | 'para-ti' | 'en-vivo' | 'cerca-de-mi';

export type UserRole = 'buyer' | 'seller' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  handle: string;
  city: string;
  role: UserRole;
  interests: string[];
  avatarInitials: string;
}

export interface Seller {
  id: string;
  name: string;
  handle: string;
  city: string;
  category: string;
  bio: string;
  followersCount: number;
  completedSalesDemo: number;
  rating: number;
  avatarColor: string;
  avatarInitials: string;
  coverImageUrl: string;
  devnetPubkey: string;
  isDemoVerified: boolean;
  suspended?: boolean;
}

export interface Product {
  id: string;
  sellerId: string;
  title: string;
  category: string;
  priceBs: number;
  priceSolDemo: number;
  stock: number;
  variants: string[];
  description: string;
  shippingNote: string;
  imageUrl: string;
  estimatedDelivery?: string;
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  orderId?: string;
  authorName: string;
  authorHandle: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  sellerId: string;
  variant: string;
  quantity: number;
}

export interface ReelComment {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  timeAgo: string;
  isDemo: boolean;
}

export interface VideoReel {
  id: string;
  sellerId: string;
  productId: string;
  title: string;
  caption: string;
  durationSec: number;
  likesCount: number;
  comments: ReelComment[];
  sharesCount: number;
  videoPosterUrl: string;
  videoUrl?: string;
  accentTint: string;
  highlights: string[];
  isHidden?: boolean;
}

export interface LiveChatMessage {
  id: string;
  author: string;
  text: string;
  isSeller?: boolean;
  isDemo?: boolean;
  timestamp: string;
}

export interface LiveSessionConfig {
  sellerId: string;
  productId: string;
  title: string;
  isActive: boolean;
}

export interface DirectChatThread {
  id: string;
  sellerId: string;
  lastMessageAt: string;
  unreadCount: number;
  contextLabel?: string;
  messages: Array<{
    id: string;
    sender: 'buyer' | 'seller';
    text: string;
    timestamp: string;
  }>;
}

export type OrderStatus =
  | 'CREATED_AWAITING_DEPOSIT'
  | 'ESCROW_FUNDED'
  | 'SELLER_ACCEPTED'
  | 'DELIVERED_PENDING_CONFIRMATION'
  | 'FUNDS_RELEASED'
  | 'DISPUTED'
  | 'REFUNDED';

export interface OrderDispute {
  reason: string;
  openedBy: string;
  openedAt: string;
  status: 'OPEN' | 'RESOLVED_RELEASE' | 'RESOLVED_REFUND';
  resolutionNote?: string;
  resolvedAt?: string;
}

export interface EscrowOrder {
  id: string;
  productId: string;
  productTitle: string;
  productImageUrl: string;
  variant: string;
  quantity: number;
  sellerId: string;
  sellerName: string;
  sellerPubkey: string;
  buyerName: string;
  buyerPubkey: string;
  escrowVaultPubkey: string;
  escrowProgramId?: string | null;
  escrowPda?: string | null;
  orderSeed?: number | null;
  totalBs: number;
  amountSol: number;
  status: OrderStatus;
  createdAt: string;
  depositSignature: string | null;
  acceptSignature?: string | null;
  deliverSignature?: string | null;
  releaseSignature: string | null;
  refundSignature: string | null;
  onChainVerified: boolean;
  isSimulatedTx: boolean;
  shippingAddress: string;
  deliveryOtp?: string;
  dispute?: OrderDispute | null;
  reviewSubmitted?: boolean;
  deliveryEvidence: {
    trackingCode: string;
    note: string;
    imageUrl: string;
    submittedAt: string;
  } | null;
  timeline: Array<{
    step: string;
    label: string;
    timestamp: string;
    txSignature?: string | null;
    note?: string;
  }>;
}

export interface AppNotification {
  id: string;
  type: 'order' | 'message' | 'live' | 'payment' | 'dispute' | 'follow';
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetTab?: AppTab;
}

export interface ModerationReport {
  id: string;
  targetType: 'product' | 'reel' | 'seller';
  targetId: string;
  targetTitle: string;
  reason: string;
  reporterHandle: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: UserRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface PlatformSettings {
  escrowFeePercent: number;
  confirmationWindowHours: number;
  requireDeliveryEvidence: boolean;
}

export interface EscrowServerConfig {
  network: 'devnet';
  rpcUrl: string;
  escrowVaultPubkey: string;
  escrowVaultBalanceSol: number;
  escrowProgramId?: string | null;
  escrowProgramVerified?: boolean;
  sellerPubkeys: Record<string, string>;
  bsPerSolDemo: number;
}

export type WalletKind = 'phantom' | 'demo-burner' | null;

export interface WalletState {
  kind: WalletKind;
  publicKey: string | null;
  balanceSol: number | null;
  connecting: boolean;
  airdropping: boolean;
  error: string | null;
  phantomAvailable: boolean;
}
