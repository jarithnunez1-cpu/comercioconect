import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from '@solana/web3.js';
import type { Request, Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const BS_PER_SOL_DEMO = 1050;
const DB_FILE = '/tmp/conect-comerce-db-v1.json';

const connection = new Connection(RPC_URL, 'confirmed');

interface ServerUserAccount {
  id: string;
  name: string;
  handle: string;
  city: string;
  role: 'buyer' | 'seller' | 'admin';
  interests: string[];
  avatarInitials: string;
}

interface ServerSeller {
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

interface ServerProduct {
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

interface ServerProductReview {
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

interface ServerNotification {
  id: string;
  type: 'order' | 'message' | 'live' | 'payment' | 'dispute' | 'follow';
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetTab?: 'feed' | 'explore' | 'shopping' | 'chats' | 'orders' | 'wallet' | 'profile';
}

interface ServerModerationReport {
  id: string;
  targetType: 'product' | 'reel' | 'seller';
  targetId: string;
  targetTitle: string;
  reason: string;
  reporterHandle: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

interface ServerAuditLogEntry {
  id: string;
  actor: string;
  role: 'buyer' | 'seller' | 'admin';
  action: string;
  target: string;
  timestamp: string;
}

interface ServerPlatformSettings {
  escrowFeePercent: number;
  confirmationWindowHours: number;
  requireDeliveryEvidence: boolean;
}

interface ServerReelComment {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  timeAgo: string;
  isDemo: boolean;
}

interface ServerVideoReel {
  id: string;
  sellerId: string;
  productId: string;
  title: string;
  caption: string;
  durationSec: number;
  likesCount: number;
  comments: ServerReelComment[];
  sharesCount: number;
  videoPosterUrl: string;
  videoUrl?: string;
  accentTint: string;
  highlights: string[];
  isHidden?: boolean;
}

interface ServerLiveChatMessage {
  id: string;
  author: string;
  text: string;
  isSeller?: boolean;
  isDemo?: boolean;
  timestamp: string;
}

interface ServerLiveSession {
  sellerId: string;
  productId: string;
  title: string;
  isActive: boolean;
}

interface ServerDirectChatThread {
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

interface ServerOrderDispute {
  reason: string;
  openedBy: string;
  openedAt: string;
  status: 'OPEN' | 'RESOLVED_RELEASE' | 'RESOLVED_REFUND';
  resolutionNote?: string;
  resolvedAt?: string;
}

interface ServerOrder {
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
  status: string;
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
  dispute?: ServerOrderDispute | null;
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

interface PersistedDatabase {
  escrowVaultSecret: number[];
  escrowProgramId?: string | null;
  escrowProgramVerified?: boolean;
  sellerSecrets: Record<string, number[]>;
  users: ServerUserAccount[];
  sellers: ServerSeller[];
  products: ServerProduct[];
  reels: ServerVideoReel[];
  followsByUser: Record<string, Record<string, boolean>>;
  likesByUser: Record<string, Record<string, boolean>>;
  savedProductsByUser?: Record<string, Record<string, boolean>>;
  reviews?: ServerProductReview[];
  notificationsByUser?: Record<string, ServerNotification[]>;
  reports?: ServerModerationReport[];
  auditLogs?: ServerAuditLogEntry[];
  platformSettings?: ServerPlatformSettings;
  liveSession: ServerLiveSession;
  liveMessages: ServerLiveChatMessage[];
  chatsByUser: Record<string, ServerDirectChatThread[]>;
  orders: ServerOrder[];
}

interface RuntimeDatabase {
  escrowVault: Keypair;
  escrowProgramId: string | null;
  escrowProgramVerified: boolean;
  sellerKeypairs: Record<string, Keypair>;
  users: ServerUserAccount[];
  sellers: ServerSeller[];
  products: ServerProduct[];
  reels: ServerVideoReel[];
  followsByUser: Record<string, Record<string, boolean>>;
  likesByUser: Record<string, Record<string, boolean>>;
  savedProductsByUser: Record<string, Record<string, boolean>>;
  reviews: ServerProductReview[];
  notificationsByUser: Record<string, ServerNotification[]>;
  reports: ServerModerationReport[];
  auditLogs: ServerAuditLogEntry[];
  platformSettings: ServerPlatformSettings;
  liveSession: ServerLiveSession;
  liveMessages: ServerLiveChatMessage[];
  chatsByUser: Record<string, ServerDirectChatThread[]>;
  orders: ServerOrder[];
}

function bsToSolDemoServer(bs: number): number {
  return Number((bs / BS_PER_SOL_DEMO).toFixed(4));
}

const SEED_SELLERS_BASE: Omit<ServerSeller, 'devnetPubkey'>[] = [
  {
    id: 'seller-textil',
    name: 'Textil Andina La Paz',
    handle: '@textilandina.lp',
    city: 'La Paz',
    category: 'Textiles',
    bio: 'Tejido artesanal en fibra de baby alpaca desde Sopocachi, La Paz. Envíos a todo el país con despacho verificado.',
    followersCount: 1420,
    completedSalesDemo: 38,
    rating: 4.9,
    avatarColor: '#C2410C',
    avatarInitials: 'TA',
    coverImageUrl: '/src/assets/images/video_alpaca_poncho_1795888214502.jpg',
    isDemoVerified: true,
  },
  {
    id: 'seller-cafe',
    name: 'Café Altura Yungas',
    handle: '@cafealtura.bo',
    city: 'Caranavi, La Paz',
    category: 'Café y Origen',
    bio: 'Tostaduría de microlotes de altura (1,750 msnm) en Caranavi. Tueste semanal bajo pedido para filtrado y espresso.',
    followersCount: 985,
    completedSalesDemo: 64,
    rating: 4.95,
    avatarColor: '#92400E',
    avatarInitials: 'CA',
    coverImageUrl: '/src/assets/images/video_cafe_yungas_1795888215437.jpg',
    isDemoVerified: true,
  },
  {
    id: 'seller-cuero',
    name: 'Taller Cuero Camba',
    handle: '@cuerocamba.scz',
    city: 'Santa Cruz',
    category: 'Cuero',
    bio: 'Marroquinería cosida a mano con cuero vacuno curtido vegetal en Santa Cruz de la Sierra. Garantía de costura de por vida.',
    followersCount: 1840,
    completedSalesDemo: 51,
    rating: 4.85,
    avatarColor: '#7C2D12',
    avatarInitials: 'CC',
    coverImageUrl: '/src/assets/images/video_cuero_santacruz_1795888215193.jpg',
    isDemoVerified: true,
  },
  {
    id: 'seller-ceramica',
    name: 'Cerámica Valle',
    handle: '@ceramicavalle.cbba',
    city: 'Cochabamba',
    category: 'Cerámica',
    bio: 'Gres volcánico y arcilla roja torneados a mano en Cochabamba. Esmaltes libres de plomo aptos para bebidas calientes.',
    followersCount: 760,
    completedSalesDemo: 29,
    rating: 4.9,
    avatarColor: '#44403C',
    avatarInitials: 'CV',
    coverImageUrl: '/src/assets/images/video_ceramica_cochabamba_1795888214873.jpg',
    isDemoVerified: true,
  },
  {
    id: 'seller-joyas',
    name: "Maria's Joyas Bolivianita",
    handle: '@mariasjoyas.bo',
    city: 'Cochabamba',
    category: 'Joyería',
    bio: 'Plata 925 certificada y gemas naturales de bolivianita (ametrino) talladas en taller familiar.',
    followersCount: 2310,
    completedSalesDemo: 77,
    rating: 5.0,
    avatarColor: '#6D28D9',
    avatarInitials: 'MJ',
    coverImageUrl: '/src/assets/images/live_showroom_joyeria_1795888215602.jpg',
    isDemoVerified: true,
  },
];

const SEED_PRODUCTS: ServerProduct[] = [
  {
    id: 'prod-poncho',
    sellerId: 'seller-textil',
    title: 'Poncho Telar Baby Alpaca Terracota',
    category: 'Textiles',
    priceBs: 420,
    priceSolDemo: bsToSolDemoServer(420),
    stock: 7,
    variants: ['Talla Única · Terracota/Marfil', 'Talla Única · Carbón/Arena'],
    description:
      'Tejido en telar de madera con fibra 100% baby alpaca boliviana. Abrigo ligero y respirable con terminación manual de flecos.',
    shippingNote: 'Despacho en 24 h desde La Paz · Embalaje sellado con foto de entrega.',
    imageUrl: '/src/assets/images/video_alpaca_poncho_1795888214502.jpg',
  },
  {
    id: 'prod-bufanda',
    sellerId: 'seller-textil',
    title: 'Bufanda Jacquard Alpaca Andina',
    category: 'Textiles',
    priceBs: 165,
    priceSolDemo: bsToSolDemoServer(165),
    stock: 14,
    variants: ['Ocre / Marfil', 'Azul Altiplano'],
    description:
      'Bufanda suave hipoalergénica en fibra peinada de alpaca. Ideal para clima frío de altura.',
    shippingNote: 'Envío nacional en 24–48 h desde La Paz.',
    imageUrl: '/src/assets/images/video_alpaca_poncho_1795888214502.jpg',
  },
  {
    id: 'prod-cafe',
    sellerId: 'seller-cafe',
    title: 'Café Especialidad Yungas Caturra 500 g',
    category: 'Café y Origen',
    priceBs: 105,
    priceSolDemo: bsToSolDemoServer(105),
    stock: 24,
    variants: ['Grano entero', 'Molido V60 / Filtro', 'Molido Espresso'],
    description:
      'Notas a cacao amargo, mandarina y panela. Cosechado a 1,750 msnm en Caranavi y tostado esta semana.',
    shippingNote: 'Envío nacional en 24–48 h · Bolsa con válvula desgasificadora.',
    imageUrl: '/src/assets/images/video_cafe_yungas_1795888215437.jpg',
  },
  {
    id: 'prod-kit-filtrado',
    sellerId: 'seller-cafe',
    title: 'Kit Degustación 3 Microlotes Yungas',
    category: 'Café y Origen',
    priceBs: 189,
    priceSolDemo: bsToSolDemoServer(189),
    stock: 9,
    variants: ['3 × 250 g (Caturra, Geisha, Typica)', 'Molido Filtro'],
    description:
      'Trío de cafés de altura tostados el lunes para descubrir perfiles lavados y naturales de Caranavi.',
    shippingNote: 'Incluye guía de extracción V60 y prensa francesa.',
    imageUrl: '/src/assets/images/video_cafe_yungas_1795888215437.jpg',
  },
  {
    id: 'prod-bolso',
    sellerId: 'seller-cuero',
    title: 'Morral Cruzado Cuero Coñac Artesanal',
    category: 'Cuero',
    priceBs: 350,
    priceSolDemo: bsToSolDemoServer(350),
    stock: 4,
    variants: ['Cuero Coñac', 'Cuero Café Tabaco'],
    description:
      'Cuero plena flor de 2.2 mm con herrajes de bronce macizo y costura encerada a mano. Ideal para tablet de 11 pulgadas.',
    shippingNote: 'Envío asegurado desde Santa Cruz con número de guía verificable.',
    imageUrl: '/src/assets/images/video_cuero_santacruz_1795888215193.jpg',
  },
  {
    id: 'prod-billetera',
    sellerId: 'seller-cuero',
    title: 'Billetera Slim Cuero Curtido Vegetal',
    category: 'Cuero',
    priceBs: 135,
    priceSolDemo: bsToSolDemoServer(135),
    stock: 16,
    variants: ['Coñac Clásico', 'Negro Mate'],
    description:
      '6 ranuras para tarjetas y compartimento para billetes en bolivianos y dólares, cosida con hilo encerado.',
    shippingNote: 'Despacho en el día dentro de Santa Cruz y envíos interdepartamentales.',
    imageUrl: '/src/assets/images/video_cuero_santacruz_1795888215193.jpg',
  },
  {
    id: 'prod-tazas',
    sellerId: 'seller-ceramica',
    title: 'Set 2 Tazas Espresso Gres Geométrico',
    category: 'Cerámica',
    priceBs: 140,
    priceSolDemo: bsToSolDemoServer(140),
    stock: 11,
    variants: ['Dúo Terracota + Basalto', 'Dúo Basalto Mate'],
    description:
      'Dos tazas de 90 ml con plato a juego, talladas a mano con motivos geométricos andinos y cocidas a 1,240 °C.',
    shippingNote: 'Empaque antigolpes reforzado desde Cochabamba.',
    imageUrl: '/src/assets/images/video_ceramica_cochabamba_1795888214873.jpg',
  },
  {
    id: 'prod-jarra',
    sellerId: 'seller-ceramica',
    title: 'Vaso Pour-Over Cerámica Basalto 320 ml',
    category: 'Cerámica',
    priceBs: 115,
    priceSolDemo: bsToSolDemoServer(115),
    stock: 8,
    variants: ['Basalto Mate', 'Terracota Natural'],
    description:
      'Taza térmica artesanal de pared gruesa que conserva la temperatura del café filtrado sin quemar la mano.',
    shippingNote: 'Envío protegido en espuma biodegradable desde Cochabamba.',
    imageUrl: '/src/assets/images/video_ceramica_cochabamba_1795888214873.jpg',
  },
  {
    id: 'prod-anillo',
    sellerId: 'seller-joyas',
    title: 'Anillo Plata 925 con Bolivianita Natural',
    category: 'Joyería',
    priceBs: 315,
    priceSolDemo: bsToSolDemoServer(315),
    stock: 5,
    variants: ['Talla 6', 'Talla 7', 'Talla 8'],
    description:
      'Pieza única trabajada en plata esterlina 925 con gema natural de bolivianita (amatista y citrino fusionados) de mina Anahí.',
    shippingNote: 'Incluye estuche de terciopelo y certificado de origen artesanal.',
    imageUrl: '/src/assets/images/live_showroom_joyeria_1795888215602.jpg',
  },
  {
    id: 'prod-dije',
    sellerId: 'seller-joyas',
    title: 'Collar Plata 925 Gota Bolivianita',
    category: 'Joyería',
    priceBs: 270,
    priceSolDemo: bsToSolDemoServer(270),
    stock: 6,
    variants: ['Cadena 45 cm', 'Cadena 50 cm'],
    description:
      'Dije facetado en corte gota con engaste artesanal en plata 925 pulida a mano.',
    shippingNote: 'Envío asegurado a todo el país con seguimiento Escrow.',
    imageUrl: '/src/assets/images/live_showroom_joyeria_1795888215602.jpg',
  },
];

const SEED_REELS: ServerVideoReel[] = [
  {
    id: 'reel-1',
    sellerId: 'seller-textil',
    productId: 'prod-poncho',
    title: 'Así tejemos el Poncho Baby Alpaca en Sopocachi',
    caption:
      'Cada poncho toma 4 días en telar manual. Pagando con Solana Escrow, el monto queda retenido hasta que confirmes la entrega.',
    durationSec: 18,
    likesCount: 342,
    sharesCount: 48,
    videoPosterUrl: '/src/assets/images/video_alpaca_poncho_1795888214502.jpg',
    accentTint: '#10B981',
    highlights: ['Fibra 100% baby alpaca', 'Telar artesanal', 'Pago protegido en Escrow'],
    comments: [
      {
        id: 'c-1',
        authorName: 'Camila Rojas',
        authorHandle: '@camilar',
        text: '¿Tienen envío a Cochabamba para esta semana?',
        timeAgo: 'Hace 12 min',
        isDemo: true,
      },
      {
        id: 'c-2',
        authorName: 'Textil Andina La Paz',
        authorHandle: '@textilandina.lp',
        text: '¡Sí! Despachamos hoy mismo y subimos foto de guía en el pedido.',
        timeAgo: 'Hace 8 min',
        isDemo: true,
      },
    ],
  },
  {
    id: 'reel-2',
    sellerId: 'seller-cafe',
    productId: 'prod-cafe',
    title: 'Extracción V60 con lote recién tostado de Caranavi',
    caption:
      'Cosecha de 1,750 msnm en los Yungas. Pide grano entero o molido a medida y libera los fondos al recibir tu bolsa.',
    durationSec: 15,
    likesCount: 518,
    sharesCount: 92,
    videoPosterUrl: '/src/assets/images/video_cafe_yungas_1795888215437.jpg',
    accentTint: '#10B981',
    highlights: ['Tueste semanal', 'Caranavi 1,750 msnm', 'Molido personalizado'],
    comments: [
      {
        id: 'c-3',
        authorName: 'Diego Arce',
        authorHandle: '@diegoarce',
        text: 'Probé el lote pasado en prensa francesa y estuvo brutal.',
        timeAgo: 'Hace 25 min',
        isDemo: true,
      },
    ],
  },
  {
    id: 'reel-3',
    sellerId: 'seller-cuero',
    productId: 'prod-bolso',
    title: 'Costura a mano en cuero coñac · Taller Santa Cruz',
    caption:
      'Cuero plena flor sin forros sintéticos. Observa el acabado de los bordes antes de hacer tu orden protegida.',
    durationSec: 21,
    likesCount: 419,
    sharesCount: 64,
    videoPosterUrl: '/src/assets/images/video_cuero_santacruz_1795888215193.jpg',
    accentTint: '#10B981',
    highlights: ['Cuero plena flor', 'Bronce macizo', 'Evidencia antes de liberar'],
    comments: [
      {
        id: 'c-4',
        authorName: 'Valeria Cruz',
        authorHandle: '@valecruz',
        text: '¿Entra una iPad de 11 pulgadas con funda?',
        timeAgo: 'Hace 40 min',
        isDemo: true,
      },
    ],
  },
  {
    id: 'reel-4',
    sellerId: 'seller-ceramica',
    productId: 'prod-tazas',
    title: 'Dúo espresso de gres volcánico y arcilla roja',
    caption:
      'Horneadas a 1,240 °C en Cochabamba. Despachamos con empaque reforzado y confirmación de recepción en Devnet.',
    durationSec: 16,
    likesCount: 287,
    sharesCount: 31,
    videoPosterUrl: '/src/assets/images/video_ceramica_cochabamba_1795888214873.jpg',
    accentTint: '#10B981',
    highlights: ['Gres alta temperatura', 'Tallado a mano', 'Dúo con platos'],
    comments: [
      {
        id: 'c-5',
        authorName: 'Mateo Siles',
        authorHandle: '@mateosiles',
        text: 'El contraste entre el negro basalto y terracota se ve increíble.',
        timeAgo: 'Hace 1 h',
        isDemo: true,
      },
    ],
  },
  {
    id: 'reel-5',
    sellerId: 'seller-joyas',
    productId: 'prod-anillo',
    title: 'Tallado de bolivianita natural en plata 925',
    caption:
      'Desde nuestro taller en Cochabamba. Suscríbete para recibir avisos cuando abramos Live Shopping con piezas únicas.',
    durationSec: 17,
    likesCount: 612,
    sharesCount: 105,
    videoPosterUrl: '/src/assets/images/live_showroom_joyeria_1795888215602.jpg',
    accentTint: '#10B981',
    highlights: ['Plata 925', 'Gema bolivianita', 'Showroom en Vivo'],
    comments: [
      {
        id: 'c-6',
        authorName: 'Lucía V.',
        authorHandle: '@luciav',
        text: 'Ya me suscribí para no perderme el próximo Live.',
        timeAgo: 'Hace 18 min',
        isDemo: true,
      },
    ],
  },
];

const DEFAULT_CHATS: ServerDirectChatThread[] = [
  {
    id: 'chat-textil',
    sellerId: 'seller-textil',
    lastMessageAt: '10:14',
    unreadCount: 1,
    messages: [
      {
        id: 'm-1',
        sender: 'buyer',
        text: 'Hola, ¿el Poncho Baby Alpaca Terracota tiene envío hoy a Cochabamba?',
        timestamp: '10:12',
      },
      {
        id: 'm-2',
        sender: 'seller',
        text: '¡Hola! Sí, despachamos hoy mismo por flota y subimos la foto de la guía al pedido en Escrow.',
        timestamp: '10:14',
      },
    ],
  },
  {
    id: 'chat-joyas',
    sellerId: 'seller-joyas',
    lastMessageAt: 'Ayer',
    unreadCount: 0,
    messages: [
      {
        id: 'm-3',
        sender: 'buyer',
        text: 'Vi el anillo de bolivianita en el Live, ¿queda talla 7?',
        timestamp: 'Ayer',
      },
      {
        id: 'm-4',
        sender: 'seller',
        text: 'Sí, tenemos 2 unidades disponibles en talla 7. Puedes reservar con Comprar 1-Tap.',
        timestamp: 'Ayer',
      },
    ],
  },
];

const SEED_LIVE_MESSAGES: ServerLiveChatMessage[] = [
  {
    id: 'lc-1',
    author: 'Lucía V.',
    text: '¡Hola María! Qué bonitos los anillos de bolivianita morada.',
    isDemo: true,
    timestamp: '19:41',
  },
  {
    id: 'lc-2',
    author: "Maria's Joyas",
    text: 'Bienvenidos al showroom en vivo. Hoy tenemos talla 6, 7 y 8 listas para envío con pago protegido en Solana.',
    isSeller: true,
    isDemo: true,
    timestamp: '19:41',
  },
  {
    id: 'lc-3',
    author: 'Carlos M.',
    text: '¿Si compro ahora en SOL de Devnet, cuándo envían a La Paz?',
    isDemo: true,
    timestamp: '19:42',
  },
];

const SEED_REVIEWS: ServerProductReview[] = [
  {
    id: 'rev-1',
    productId: 'prod-cafe',
    orderId: 'FC-DEMO-1042',
    authorName: 'Sofía Mendoza',
    authorHandle: '@sofia_m',
    rating: 5,
    comment: 'Aroma increíble desde que abres la bolsa. Llegó en menos de 24 horas en La Paz con evidencia fotográfica.',
    createdAt: 'Hace 2 días',
    verifiedPurchase: true,
  },
  {
    id: 'rev-2',
    productId: 'prod-poncho',
    authorName: 'Diego Arandia',
    authorHandle: '@diego_lp',
    rating: 5,
    comment: 'La fibra baby alpaca es muy suave y el tejido terracota luce mejor en persona que en el video.',
    createdAt: 'Hace 5 días',
    verifiedPurchase: true,
  },
  {
    id: 'rev-3',
    productId: 'prod-anillo',
    authorName: 'Valeria Suárez',
    authorHandle: '@valesuarez',
    rating: 5,
    comment: 'Lo compré durante el Live Shopping y llegó con certificado de plata 925.',
    createdAt: 'Hace 1 semana',
    verifiedPurchase: true,
  },
  {
    id: 'rev-4',
    productId: 'prod-bolso',
    authorName: 'Carlos Méndez',
    authorHandle: '@cmendez_scz',
    rating: 4.8,
    comment: 'Cuero grueso y herrajes sólidos. Excelente atención por el chat directo.',
    createdAt: 'Hace 1 semana',
    verifiedPurchase: true,
  },
];

const DEFAULT_NOTIFICATIONS: ServerNotification[] = [
  {
    id: 'notif-1',
    type: 'live',
    title: 'Showroom en Vivo activo',
    body: "Maria's Joyas Bolivianita está mostrando piezas únicas en Live Shopping.",
    timestamp: 'Ahora',
    read: false,
    targetTab: 'feed',
  },
  {
    id: 'notif-2',
    type: 'order',
    title: 'Pedido #FC-DEMO-1042 completado',
    body: 'La entrega fue confirmada y el pago protegido fue liquidado al comercio.',
    timestamp: 'Hace 12 min',
    read: false,
    targetTab: 'orders',
  },
  {
    id: 'notif-3',
    type: 'message',
    title: 'Mensaje nuevo de Textil Andina La Paz',
    body: 'Tienes una respuesta pendiente en tu conversación directa.',
    timestamp: 'Hace 1 h',
    read: true,
    targetTab: 'chats',
  },
];

const SEED_REPORTS: ServerModerationReport[] = [
  {
    id: 'rep-101',
    targetType: 'product',
    targetId: 'prod-bufanda',
    targetTitle: 'Bufanda Jacquard Alpaca Andina',
    reason: 'Solicitar confirmación de ficha técnica de composición 100% alpaca.',
    reporterHandle: '@auditor_bo',
    status: 'open',
    createdAt: 'Hoy · 10:15',
  },
];

const DEFAULT_PLATFORM_SETTINGS: ServerPlatformSettings = {
  escrowFeePercent: 2.5,
  confirmationWindowHours: 72,
  requireDeliveryEvidence: true,
};

function saveDatabase(db: RuntimeDatabase): void {
  try {
    const sellerSecrets: Record<string, number[]> = {};
    for (const [id, kp] of Object.entries(db.sellerKeypairs)) {
      sellerSecrets[id] = Array.from(kp.secretKey);
    }
    const payload: PersistedDatabase = {
      escrowVaultSecret: Array.from(db.escrowVault.secretKey),
      escrowProgramId: db.escrowProgramId,
      escrowProgramVerified: db.escrowProgramVerified,
      sellerSecrets,
      users: db.users,
      sellers: db.sellers,
      products: db.products,
      reels: db.reels,
      followsByUser: db.followsByUser,
      likesByUser: db.likesByUser,
      savedProductsByUser: db.savedProductsByUser,
      reviews: db.reviews,
      notificationsByUser: db.notificationsByUser,
      reports: db.reports,
      auditLogs: db.auditLogs,
      platformSettings: db.platformSettings,
      liveSession: db.liveSession,
      liveMessages: db.liveMessages,
      chatsByUser: db.chatsByUser,
      orders: db.orders,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(payload, null, 2));
  } catch (err) {
    console.warn('Failed saving database:', err);
  }
}

async function loadOrCreateDatabase(): Promise<RuntimeDatabase> {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as PersistedDatabase;
      const escrowVault = await Keypair.fromSecretKey(
        Uint8Array.from(raw.escrowVaultSecret),
      );
      const sellerKeypairs: Record<string, Keypair> = {};
      for (const s of raw.sellers) {
        if (raw.sellerSecrets[s.id]) {
          sellerKeypairs[s.id] = await Keypair.fromSecretKey(
            Uint8Array.from(raw.sellerSecrets[s.id]),
          );
        } else {
          sellerKeypairs[s.id] = await Keypair.generate();
        }
      }
      return {
        escrowVault,
        escrowProgramId: raw.escrowProgramId || null,
        escrowProgramVerified: Boolean(raw.escrowProgramVerified),
        sellerKeypairs,
        users: raw.users || [],
        sellers: raw.sellers || [],
        products: raw.products || SEED_PRODUCTS,
        reels: raw.reels || SEED_REELS,
        followsByUser: raw.followsByUser || {},
        likesByUser: raw.likesByUser || {},
        savedProductsByUser: raw.savedProductsByUser || {},
        reviews: raw.reviews || SEED_REVIEWS,
        notificationsByUser: raw.notificationsByUser || {},
        reports: raw.reports || SEED_REPORTS,
        auditLogs: raw.auditLogs || [],
        platformSettings: raw.platformSettings || DEFAULT_PLATFORM_SETTINGS,
        liveSession: raw.liveSession || {
          sellerId: 'seller-joyas',
          productId: 'prod-anillo',
          title: 'Showroom Joyería Plata 925 y Bolivianita',
          isActive: true,
        },
        liveMessages: raw.liveMessages || SEED_LIVE_MESSAGES,
        chatsByUser: raw.chatsByUser || {},
        orders: raw.orders || [],
      };
    }
  } catch (err) {
    console.warn('Could not load persisted DB, initializing fresh DB:', err);
  }

  const escrowVault = await Keypair.generate();
  const sellerKeypairs: Record<string, Keypair> = {};
  const sellers: ServerSeller[] = [];
  for (const base of SEED_SELLERS_BASE) {
    const kp = await Keypair.generate();
    sellerKeypairs[base.id] = kp;
    sellers.push({
      ...base,
      devnetPubkey: kp.publicKey.toBase58(),
    });
  }

  const now = new Date();
  const earlier = new Date(now.getTime() - 1000 * 60 * 95).toISOString();
  const mid = new Date(now.getTime() - 1000 * 60 * 50).toISOString();
  const done = new Date(now.getTime() - 1000 * 60 * 12).toISOString();

  const sampleOrders: ServerOrder[] = [
    {
      id: 'FC-DEMO-1042',
      productId: 'prod-cafe',
      productTitle: 'Café Especialidad Yungas Caturra 500 g',
      productImageUrl: '/src/assets/images/video_cafe_yungas_1795888215437.jpg',
      variant: 'Molido V60 / Filtro',
      quantity: 1,
      sellerId: 'seller-cafe',
      sellerName: 'Café Altura Yungas',
      sellerPubkey: sellerKeypairs['seller-cafe'].publicKey.toBase58(),
      buyerName: 'Sofía Mendoza (Demo)',
      buyerPubkey: 'DemoBuyerEjemplo11111111111111111111111111',
      escrowVaultPubkey: escrowVault.publicKey.toBase58(),
      totalBs: 105,
      amountSol: 0.1,
      status: 'FUNDS_RELEASED',
      createdAt: earlier,
      depositSignature: null,
      releaseSignature: null,
      refundSignature: null,
      onChainVerified: false,
      isSimulatedTx: true,
      shippingAddress: 'Av. 6 de Agosto 2450, Sopocachi, La Paz',
      deliveryEvidence: {
        trackingCode: 'BOL-YUN-8841',
        note: 'Entregado en portería con sello intacto (registro de ejemplo precargado).',
        imageUrl: '/src/assets/images/delivery_evidence_demo_1795888216359.jpg',
        submittedAt: mid,
      },
      timeline: [
        { step: 'CREATED', label: 'Orden de ejemplo precargada', timestamp: earlier },
        {
          step: 'ESCROW_FUNDED',
          label: 'Fondos retenidos en custodia (ejemplo simulado)',
          timestamp: earlier,
        },
        {
          step: 'SELLER_ACCEPTED',
          label: 'Café Altura Yungas aceptó la orden',
          timestamp: mid,
        },
        {
          step: 'DELIVERED',
          label: 'Entrega registrada con evidencia fotográfica',
          timestamp: mid,
        },
        {
          step: 'FUNDS_RELEASED',
          label: 'Comprador confirmó recepción y liberó fondos',
          timestamp: done,
        },
      ],
    },
  ];

  const db: RuntimeDatabase = {
    escrowVault,
    escrowProgramId: null,
    escrowProgramVerified: false,
    sellerKeypairs,
    users: [
      {
        id: 'user-demo-sofia',
        name: 'Sofía Mendoza',
        handle: '@sofia_m',
        city: 'La Paz',
        role: 'buyer',
        interests: ['Textiles', 'Café y Origen', 'Joyería'],
        avatarInitials: 'SM',
      },
    ],
    sellers,
    products: SEED_PRODUCTS,
    reels: SEED_REELS,
    followsByUser: {
      'user-demo-sofia': {},
    },
    likesByUser: {},
    savedProductsByUser: {
      'user-demo-sofia': { 'prod-poncho': true, 'prod-anillo': true },
    },
    reviews: SEED_REVIEWS,
    notificationsByUser: {
      'user-demo-sofia': structuredClone(DEFAULT_NOTIFICATIONS),
    },
    reports: SEED_REPORTS,
    auditLogs: [
      {
        id: 'audit-1',
        actor: 'Sistema Comercio Conect',
        role: 'admin',
        action: 'Inicialización de plataforma y bóveda Devnet',
        target: 'PlatformSettings',
        timestamp: earlier,
      },
    ],
    platformSettings: DEFAULT_PLATFORM_SETTINGS,
    liveSession: {
      sellerId: 'seller-joyas',
      productId: 'prod-anillo',
      title: 'Showroom Joyería Plata 925 y Bolivianita',
      isActive: true,
    },
    liveMessages: SEED_LIVE_MESSAGES,
    chatsByUser: {
      'user-demo-sofia': structuredClone(DEFAULT_CHATS),
    },
    orders: sampleOrders,
  };

  saveDatabase(db);
  return db;
}

let db: RuntimeDatabase;

async function getBalanceSolSafe(pubkeyStr: string): Promise<number> {
  try {
    const lamports = await connection.getBalance(new PublicKey(pubkeyStr), 'confirmed');
    return Number((Number(lamports) / LAMPORTS_PER_SOL).toFixed(4));
  } catch {
    return 0;
  }
}

function getUserChats(userId: string): ServerDirectChatThread[] {
  if (!db.chatsByUser[userId]) {
    db.chatsByUser[userId] = structuredClone(DEFAULT_CHATS);
    saveDatabase(db);
  }
  return db.chatsByUser[userId];
}

function getUserNotifications(userId: string): ServerNotification[] {
  if (!db.notificationsByUser[userId]) {
    db.notificationsByUser[userId] = structuredClone(DEFAULT_NOTIFICATIONS);
    saveDatabase(db);
  }
  return db.notificationsByUser[userId];
}

function pushNotificationForAll(
  notif: Omit<ServerNotification, 'id' | 'timestamp' | 'read'>,
): void {
  const entry: ServerNotification = {
    ...notif,
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }),
    read: false,
  };
  for (const uid of Object.keys(db.notificationsByUser)) {
    db.notificationsByUser[uid].unshift({ ...entry });
    db.notificationsByUser[uid] = db.notificationsByUser[uid].slice(0, 30);
  }
  if (!db.notificationsByUser['user-demo-sofia']) {
    db.notificationsByUser['user-demo-sofia'] = [{ ...entry }, ...structuredClone(DEFAULT_NOTIFICATIONS)];
  }
}

function addAuditLog(
  actor: string,
  role: 'buyer' | 'seller' | 'admin',
  action: string,
  target: string,
): void {
  db.auditLogs.unshift({
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    actor,
    role,
    action,
    target,
    timestamp: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 80);
}

async function startServer() {
  db = await loadOrCreateDatabase();
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, network: 'devnet' });
  });

  app.get('/api/bootstrap', async (req: Request, res: Response) => {
    const userId = String(req.query.userId || 'user-demo-sofia');
    const escrowVaultPubkey = db.escrowVault.publicKey.toBase58();
    const escrowVaultBalanceSol = await getBalanceSolSafe(escrowVaultPubkey);
    const sellerPubkeys: Record<string, string> = {};
    for (const [id, kp] of Object.entries(db.sellerKeypairs)) {
      sellerPubkeys[id] = kp.publicKey.toBase58();
    }

    res.json({
      users: db.users,
      sellers: db.sellers,
      products: db.products,
      reels: db.reels,
      followedSellers: db.followsByUser[userId] || {},
      likedReels: db.likesByUser[userId] || {},
      savedProducts: db.savedProductsByUser[userId] || {},
      reviews: db.reviews,
      notifications: getUserNotifications(userId),
      reports: db.reports,
      auditLogs: db.auditLogs,
      platformSettings: db.platformSettings,
      liveSession: db.liveSession,
      liveMessages: db.liveMessages,
      chatThreads: getUserChats(userId),
      orders: db.orders,
      escrowConfig: {
        network: 'devnet',
        rpcUrl: RPC_URL,
        escrowVaultPubkey,
        escrowVaultBalanceSol,
        escrowProgramId: db.escrowProgramId,
        escrowProgramVerified: db.escrowProgramVerified,
        sellerPubkeys,
        bsPerSolDemo: BS_PER_SOL_DEMO,
      },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as Partial<ServerUserAccount>;
    const cleanName = (body.name || 'Usuario Demo').trim();
    const rawHandle = (body.handle || cleanName.toLowerCase().replace(/\s+/g, '')).trim();
    const cleanHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const validRole =
      body.role === 'seller' || body.role === 'admin' ? body.role : 'buyer';

    let user = db.users.find(
      (u) => u.handle.toLowerCase() === cleanHandle.toLowerCase() || u.id === body.id,
    );

    if (!user) {
      const parts = cleanName.split(/\s+/).filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();
      user = {
        id: body.id || `user-${Date.now()}`,
        name: cleanName,
        handle: cleanHandle,
        city: body.city || 'La Paz',
        role: validRole,
        interests:
          Array.isArray(body.interests) && body.interests.length > 0
            ? body.interests
            : ['Textiles', 'Café y Origen'],
        avatarInitials: initials || 'US',
      };
      db.users.unshift(user);
    } else {
      user.name = cleanName;
      user.city = body.city || user.city;
      user.role = validRole;
      if (Array.isArray(body.interests) && body.interests.length > 0) {
        user.interests = body.interests;
      }
    }

    saveDatabase(db);
    res.json({
      user,
      followedSellers: db.followsByUser[user.id] || {},
      likedReels: db.likesByUser[user.id] || {},
      savedProducts: db.savedProductsByUser[user.id] || {},
      notifications: getUserNotifications(user.id),
      chatThreads: getUserChats(user.id),
    });
  });

  app.post('/api/sellers/:id/follow', (req: Request, res: Response) => {
    const seller = db.sellers.find((s) => s.id === req.params.id);
    if (!seller) {
      res.status(404).json({ error: 'Vendedor no encontrado' });
      return;
    }
    const { userId = 'user-demo-sofia' } = req.body as { userId?: string };
    if (!db.followsByUser[userId]) db.followsByUser[userId] = {};
    const nextState = !db.followsByUser[userId][seller.id];
    db.followsByUser[userId][seller.id] = nextState;
    seller.followersCount = Math.max(0, seller.followersCount + (nextState ? 1 : -1));
    saveDatabase(db);
    res.json({
      sellerId: seller.id,
      following: nextState,
      followersCount: seller.followersCount,
      followedSellers: db.followsByUser[userId],
    });
  });

  app.post('/api/reels/:id/like', (req: Request, res: Response) => {
    const reel = db.reels.find((r) => r.id === req.params.id);
    if (!reel) {
      res.status(404).json({ error: 'Video no encontrado' });
      return;
    }
    const { userId = 'user-demo-sofia' } = req.body as { userId?: string };
    if (!db.likesByUser[userId]) db.likesByUser[userId] = {};
    const nextLiked = !db.likesByUser[userId][reel.id];
    db.likesByUser[userId][reel.id] = nextLiked;
    reel.likesCount = Math.max(0, reel.likesCount + (nextLiked ? 1 : -1));
    saveDatabase(db);
    res.json({
      reelId: reel.id,
      liked: nextLiked,
      likesCount: reel.likesCount,
      likedReels: db.likesByUser[userId],
    });
  });

  app.post('/api/reels/:id/comment', (req: Request, res: Response) => {
    const reel = db.reels.find((r) => r.id === req.params.id);
    if (!reel) {
      res.status(404).json({ error: 'Video no encontrado' });
      return;
    }
    const { authorName, authorHandle, text } = req.body as {
      authorName?: string;
      authorHandle?: string;
      text?: string;
    };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Comentario vacío' });
      return;
    }
    const comment: ServerReelComment = {
      id: `c-${Date.now()}`,
      authorName: authorName || 'Usuario',
      authorHandle: authorHandle || '@usuario',
      text: text.trim(),
      timeAgo: 'Ahora',
      isDemo: false,
    };
    reel.comments.push(comment);
    saveDatabase(db);
    res.status(201).json({ comment, comments: reel.comments });
  });

  app.post('/api/products', (req: Request, res: Response) => {
    const body = req.body as {
      sellerId: string;
      title: string;
      category: string;
      priceBs: number;
      variant: string;
      description: string;
      imageUrl?: string;
      videoUrl?: string;
    };
    const seller = db.sellers.find((s) => s.id === body.sellerId) || db.sellers[0];
    const prodId = `prod-${Date.now()}`;
    const mediaPoster = body.imageUrl || seller.coverImageUrl;

    const product: ServerProduct = {
      id: prodId,
      sellerId: seller.id,
      title: (body.title || 'Producto Nuevo').trim(),
      category: body.category || seller.category,
      priceBs: Math.max(10, Number(body.priceBs) || 150),
      priceSolDemo: bsToSolDemoServer(Math.max(10, Number(body.priceBs) || 150)),
      stock: 10,
      variants: [body.variant?.trim() || 'Estándar'],
      description:
        body.description?.trim() ||
        'Publicado desde conect comerce con pago protegido en Escrow Solana Devnet.',
      shippingNote: `Despacho desde ${seller.city} · Verificado en Escrow Devnet.`,
      imageUrl: mediaPoster,
    };

    const reel: ServerVideoReel = {
      id: `reel-${Date.now()}`,
      sellerId: seller.id,
      productId: prodId,
      title: product.title,
      caption: `${product.title} — ${product.description}`,
      durationSec: 16,
      likesCount: 1,
      comments: [],
      sharesCount: 0,
      videoPosterUrl: mediaPoster,
      videoUrl: body.videoUrl,
      accentTint: '#10B981',
      highlights: [product.category, 'Recién publicado', 'Escrow Devnet'],
    };

    db.products.unshift(product);
    db.reels.unshift(reel);
    saveDatabase(db);
    res.status(201).json({ product, reel });
  });

  app.post('/api/products/:id/save', (req: Request, res: Response) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    const { userId = 'user-demo-sofia' } = req.body as { userId?: string };
    if (!db.savedProductsByUser[userId]) db.savedProductsByUser[userId] = {};
    const next = !db.savedProductsByUser[userId][product.id];
    db.savedProductsByUser[userId][product.id] = next;
    saveDatabase(db);
    res.json({
      productId: product.id,
      saved: next,
      savedProducts: db.savedProductsByUser[userId],
    });
  });

  app.patch('/api/products/:id', (req: Request, res: Response) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    const body = req.body as {
      title?: string;
      priceBs?: number;
      stock?: number;
      isActive?: boolean;
      actor?: string;
    };
    if (typeof body.title === 'string' && body.title.trim()) {
      product.title = body.title.trim();
    }
    if (typeof body.priceBs === 'number' && Number.isFinite(body.priceBs) && body.priceBs >= 10) {
      product.priceBs = Math.round(body.priceBs);
      product.priceSolDemo = bsToSolDemoServer(product.priceBs);
    }
    if (typeof body.stock === 'number' && Number.isFinite(body.stock) && body.stock >= 0) {
      product.stock = Math.round(body.stock);
    }
    if (typeof body.isActive === 'boolean') {
      product.isActive = body.isActive;
    }
    addAuditLog(body.actor || 'Vendedor', 'seller', 'Actualización de catálogo/stock', product.title);
    saveDatabase(db);
    res.json({ product, auditLogs: db.auditLogs });
  });

  app.post('/api/products/:id/reviews', (req: Request, res: Response) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    const { orderId, authorName, authorHandle, rating, comment } = req.body as {
      orderId?: string;
      authorName?: string;
      authorHandle?: string;
      rating?: number;
      comment?: string;
    };
    if (!comment?.trim()) {
      res.status(400).json({ error: 'Escribe tu opinión antes de enviar.' });
      return;
    }
    const clampedRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const review: ServerProductReview = {
      id: `rev-${Date.now()}`,
      productId: product.id,
      orderId,
      authorName: authorName || 'Comprador Verificado',
      authorHandle: authorHandle || '@comprador',
      rating: clampedRating,
      comment: comment.trim(),
      createdAt: 'Ahora',
      verifiedPurchase: Boolean(orderId),
    };
    db.reviews.unshift(review);

    if (orderId) {
      const ord = db.orders.find((o) => o.id === orderId);
      if (ord) {
        ord.reviewSubmitted = true;
      }
    }

    const sellerReviews = db.reviews.filter((r) => {
      const p = db.products.find((prod) => prod.id === r.productId);
      return p?.sellerId === product.sellerId;
    });
    const seller = db.sellers.find((s) => s.id === product.sellerId);
    if (seller && sellerReviews.length > 0) {
      const avg =
        sellerReviews.reduce((acc, r) => acc + r.rating, 0) / sellerReviews.length;
      seller.rating = Number(((seller.rating + avg) / 2).toFixed(2));
    }

    saveDatabase(db);
    res.status(201).json({ review, reviews: db.reviews, sellers: db.sellers });
  });

  app.post('/api/notifications/read-all', (req: Request, res: Response) => {
    const { userId = 'user-demo-sofia' } = req.body as { userId?: string };
    const list = getUserNotifications(userId);
    for (const item of list) {
      item.read = true;
    }
    saveDatabase(db);
    res.json({ notifications: list });
  });

  app.post('/api/live/session', (req: Request, res: Response) => {
    const { sellerId, productId, title } = req.body as Partial<ServerLiveSession>;
    const seller = db.sellers.find((s) => s.id === sellerId) || db.sellers[0];
    const product =
      db.products.find((p) => p.id === productId) ||
      db.products.find((p) => p.sellerId === seller.id) ||
      db.products[0];

    db.liveSession = {
      sellerId: seller.id,
      productId: product.id,
      title: title?.trim() || `Showroom en Vivo · ${seller.name}`,
      isActive: true,
    };
    pushNotificationForAll({
      type: 'live',
      title: `${seller.name} inició transmisión En Vivo`,
      body: db.liveSession.title,
      targetTab: 'feed',
    });
    saveDatabase(db);
    res.json({ liveSession: db.liveSession });
  });

  app.post('/api/live/messages', (req: Request, res: Response) => {
    const { author, text, isSeller } = req.body as {
      author?: string;
      text?: string;
      isSeller?: boolean;
    };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Mensaje vacío' });
      return;
    }
    const msg: ServerLiveChatMessage = {
      id: `lm-${Date.now()}`,
      author: author || 'Comprador',
      text: text.trim(),
      isSeller: !!isSeller,
      isDemo: false,
      timestamp: new Date().toLocaleTimeString('es-BO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    db.liveMessages = [...db.liveMessages.slice(-40), msg];
    saveDatabase(db);
    res.status(201).json({ message: msg, liveMessages: db.liveMessages });
  });

  app.post('/api/chats/start', (req: Request, res: Response) => {
    const { userId = 'user-demo-sofia', sellerId, contextLabel } = req.body as {
      userId?: string;
      sellerId: string;
      contextLabel?: string;
    };
    const threads = getUserChats(userId);
    let thread = threads.find((t) => t.sellerId === sellerId);
    if (!thread) {
      const seller = db.sellers.find((s) => s.id === sellerId);
      thread = {
        id: `chat-${sellerId}-${Date.now()}`,
        sellerId,
        lastMessageAt: 'Ahora',
        unreadCount: 0,
        contextLabel,
        messages: [
          {
            id: `welcome-${Date.now()}`,
            sender: 'seller',
            text: contextLabel
              ? `¡Hola! Soy de ${seller?.name || 'la tienda'}. Vi tu consulta sobre "${contextLabel}". ¿En qué te ayudamos?`
              : `¡Hola! Bienvenido a ${seller?.name || 'nuestra tienda'}. ¿En qué producto te ayudamos hoy?`,
            timestamp: new Date().toLocaleTimeString('es-BO', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ],
      };
      threads.unshift(thread);
      saveDatabase(db);
    } else if (contextLabel) {
      thread.contextLabel = contextLabel;
      saveDatabase(db);
    }
    res.json({ thread, chatThreads: threads });
  });

  app.post('/api/chats/:threadId/message', (req: Request, res: Response) => {
    const { userId = 'user-demo-sofia', text } = req.body as {
      userId?: string;
      text?: string;
    };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Mensaje vacío' });
      return;
    }
    const threads = getUserChats(userId);
    const thread = threads.find((t) => t.id === req.params.threadId);
    if (!thread) {
      res.status(404).json({ error: 'Conversación no encontrada' });
      return;
    }

    const nowTime = new Date().toLocaleTimeString('es-BO', {
      hour: '2-digit',
      minute: '2-digit',
    });

    thread.lastMessageAt = nowTime;
    thread.messages.push({
      id: `bm-${Date.now()}`,
      sender: 'buyer',
      text: text.trim(),
      timestamp: nowTime,
    });

    const seller = db.sellers.find((s) => s.id === thread.sellerId);
    const sellerProduct = db.products.find((p) => p.sellerId === thread.sellerId);
    thread.messages.push({
      id: `sm-${Date.now() + 1}`,
      sender: 'seller',
      text: `¡Gracias por escribir a ${seller?.name || 'la tienda'}! Tenemos stock de "${sellerProduct?.title || 'nuestro catálogo'}" con envío desde ${seller?.city || 'Bolivia'} y pago protegido en Escrow Devnet.`,
      timestamp: nowTime,
    });

    saveDatabase(db);
    res.status(201).json({ thread, chatThreads: threads });
  });

  async function buildEscrowConfig() {
    const escrowVaultPubkey = db.escrowVault.publicKey.toBase58();
    const escrowVaultBalanceSol = await getBalanceSolSafe(escrowVaultPubkey);
    const sellerPubkeys: Record<string, string> = {};
    for (const [id, kp] of Object.entries(db.sellerKeypairs)) {
      sellerPubkeys[id] = kp.publicKey.toBase58();
    }
    return {
      network: 'devnet' as const,
      rpcUrl: RPC_URL,
      escrowVaultPubkey,
      escrowVaultBalanceSol,
      escrowProgramId: db.escrowProgramId,
      escrowProgramVerified: db.escrowProgramVerified,
      sellerPubkeys,
      bsPerSolDemo: BS_PER_SOL_DEMO,
    };
  }

  app.get('/api/escrow/info', async (_req: Request, res: Response) => {
    res.json(await buildEscrowConfig());
  });

  app.post('/api/escrow/program-id', async (req: Request, res: Response) => {
    const rawProgramId = String((req.body as { programId?: unknown })?.programId ?? '').trim();

    if (!rawProgramId) {
      db.escrowProgramId = null;
      db.escrowProgramVerified = false;
      saveDatabase(db);
      res.json({
        ok: true,
        verified: false,
        message: 'Program ID desconectado. La app usará la bóveda Devnet del MVP.',
        escrowConfig: await buildEscrowConfig(),
      });
      return;
    }

    let pk: PublicKey;
    try {
      pk = new PublicKey(rawProgramId);
    } catch {
      res.status(400).json({
        error: 'El Program ID ingresado no tiene formato válido de clave pública Solana.',
      });
      return;
    }

    try {
      const accountInfo = await connection.getAccountInfo(pk, 'confirmed');
      if (!accountInfo) {
        res.status(400).json({
          error:
            'No se encontró esa cuenta en Solana Devnet. Asegúrate de haber desplegado el programa en Devnet primero.',
        });
        return;
      }
      if (!accountInfo.executable) {
        res.status(400).json({
          error:
            'La dirección existe en Devnet pero NO es un programa ejecutable. Verifica que copiaste el Program ID del deploy de Anchor.',
        });
        return;
      }

      db.escrowProgramId = pk.toBase58();
      db.escrowProgramVerified = true;
      saveDatabase(db);
      res.json({
        ok: true,
        verified: true,
        message: 'Smart Contract Anchor verificado y activo en Solana Devnet.',
        escrowConfig: await buildEscrowConfig(),
      });
    } catch (err) {
      res.status(502).json({
        error: `No se pudo consultar Solana Devnet para verificar el Program ID: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  });

  app.get('/api/escrow/pda/:pda', async (req: Request, res: Response) => {
    let pdaPk: PublicKey;
    try {
      pdaPk = new PublicKey(req.params.pda);
    } catch {
      res.status(400).json({ error: 'Dirección PDA inválida.' });
      return;
    }

    try {
      const info = await connection.getAccountInfo(pdaPk, 'confirmed');
      if (!info) {
        res.status(404).json({ error: 'Cuenta PDA no encontrada en Solana Devnet.' });
        return;
      }

      const buf = Buffer.from(info.data);
      if (buf.length < 110) {
        res.status(400).json({
          error: 'La cuenta existe en Devnet pero su tamaño no corresponde a EscrowOrder.',
        });
        return;
      }

      const statusNum = buf.readUInt8(88);
      const statusNames: Record<number, string> = {
        1: 'Funded',
        2: 'SellerAccepted',
        3: 'Delivered',
        4: 'Released',
        5: 'Refunded',
      };
      const trackingLen = Math.min(32, buf.readUInt32LE(106));
      const trackingEnd = Math.min(buf.length, 110 + trackingLen);
      const trackingCode = buf.subarray(110, trackingEnd).toString('utf8');

      res.json({
        pda: pdaPk.toBase58(),
        ownerProgram: String(info.owner.toBase58()),
        lamports: Number(info.lamports),
        balanceSol: Number((Number(info.lamports) / LAMPORTS_PER_SOL).toFixed(6)),
        buyer: String(new PublicKey(buf.subarray(8, 40)).toBase58()),
        seller: String(new PublicKey(buf.subarray(40, 72)).toBase58()),
        orderSeed: buf.readBigUInt64LE(72).toString(),
        amountLamports: Number(buf.readBigUInt64LE(80)),
        amountSol: Number((Number(buf.readBigUInt64LE(80)) / LAMPORTS_PER_SOL).toFixed(6)),
        statusCode: statusNum,
        statusLabel: statusNames[statusNum] || `Unknown(${statusNum})`,
        bump: buf.readUInt8(89),
        createdAt: Number(buf.readBigInt64LE(90)),
        updatedAt: Number(buf.readBigInt64LE(98)),
        trackingCode,
      });
    } catch (err) {
      res.status(502).json({
        error: `Error leyendo PDA en Devnet: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  });

  app.get('/api/wallet/balance/:pubkey', async (req: Request, res: Response) => {
    try {
      const pubkey = new PublicKey(req.params.pubkey);
      const lamports = Number(await connection.getBalance(pubkey, 'confirmed'));
      res.json({
        pubkey: pubkey.toBase58(),
        lamports,
        balanceSol: Number((lamports / LAMPORTS_PER_SOL).toFixed(4)),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Dirección Solana inválida',
      });
    }
  });

  app.post('/api/wallet/airdrop', async (req: Request, res: Response) => {
    const { publicKey, amountSol = 1 } = req.body as {
      publicKey?: string;
      amountSol?: number;
    };
    if (!publicKey) {
      res.status(400).json({ error: 'Se requiere publicKey.' });
      return;
    }

    try {
      const pk = new PublicKey(publicKey);
      const lamports = Math.min(Number(amountSol) || 1, 2) * LAMPORTS_PER_SOL;
      const sig = await connection.requestAirdrop(pk, lamports);
      const latest = await connection.getLatestBlockhash('confirmed');
      await connection.confirmTransaction(
        {
          signature: sig,
          blockhash: latest.blockhash,
          lastValidBlockHeight: latest.lastValidBlockHeight,
        },
        'confirmed',
      );
      const balanceSol = await getBalanceSolSafe(pk.toBase58());
      res.json({ ok: true, signature: sig, balanceSol });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit =
        msg.includes('429') ||
        msg.toLowerCase().includes('airdrop') ||
        msg.toLowerCase().includes('too many requests') ||
        msg.toLowerCase().includes('faucet');
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'El faucet público de Solana Devnet alcanzó su límite temporal (HTTP 429). Puedes recibir SOL gratis en faucet.solana.com o usar tu wallet Phantom con saldo Devnet.'
          : `Error solicitando airdrop en Devnet: ${msg}`,
        faucetUrl: 'https://faucet.solana.com',
      });
    }
  });

  app.get('/api/orders', (_req: Request, res: Response) => {
    res.json({ orders: db.orders });
  });

  app.post('/api/orders', async (req: Request, res: Response) => {
    const body = req.body as {
      productId: string;
      productTitle: string;
      productImageUrl: string;
      variant: string;
      quantity: number;
      sellerId: string;
      sellerName: string;
      buyerName: string;
      buyerPubkey: string;
      totalBs: number;
      amountSol: number;
      shippingAddress: string;
    };

    const catalogProduct = db.products.find((p) => p.id === body.productId);
    const qty = Math.max(1, Number(body.quantity) || 1);
    if (catalogProduct && catalogProduct.stock < qty) {
      res.status(400).json({
        error: `Stock insuficiente para "${catalogProduct.title}". Disponible: ${catalogProduct.stock}.`,
      });
      return;
    }

    const sellerKp = db.sellerKeypairs[body.sellerId] || (await Keypair.generate());
    if (!db.sellerKeypairs[body.sellerId]) {
      db.sellerKeypairs[body.sellerId] = sellerKp;
    }

    const now = new Date().toISOString();
    const orderId = `FC-${Math.floor(1000 + Math.random() * 9000)}`;
    const otp = String(Math.floor(1000 + Math.random() * 9000));

    if (catalogProduct) {
      catalogProduct.stock = Math.max(0, catalogProduct.stock - qty);
    }

    const order: ServerOrder = {
      id: orderId,
      productId: body.productId,
      productTitle: body.productTitle,
      productImageUrl: body.productImageUrl,
      variant: body.variant,
      quantity: qty,
      sellerId: body.sellerId,
      sellerName: body.sellerName,
      sellerPubkey: sellerKp.publicKey.toBase58(),
      buyerName: body.buyerName || 'Comprador Demo',
      buyerPubkey: body.buyerPubkey,
      escrowVaultPubkey: db.escrowVault.publicKey.toBase58(),
      totalBs: catalogProduct ? catalogProduct.priceBs * qty : Number(body.totalBs),
      amountSol: catalogProduct
        ? bsToSolDemoServer(catalogProduct.priceBs * qty)
        : Number(body.amountSol),
      status: 'CREATED_AWAITING_DEPOSIT',
      createdAt: now,
      depositSignature: null,
      releaseSignature: null,
      refundSignature: null,
      onChainVerified: false,
      isSimulatedTx: false,
      shippingAddress: body.shippingAddress || 'Dirección de demostración, Bolivia',
      deliveryOtp: otp,
      dispute: null,
      reviewSubmitted: false,
      deliveryEvidence: null,
      timeline: [
        {
          step: 'CREATED',
          label: 'Orden creada — esperando depósito en Pago Protegido (Escrow)',
          timestamp: now,
        },
      ],
    };

    db.orders.unshift(order);
    pushNotificationForAll({
      type: 'order',
      title: `Pedido ${orderId} creado`,
      body: `${order.productTitle} · Esperando confirmación de pago protegido.`,
      targetTab: 'orders',
    });
    saveDatabase(db);
    res.status(201).json({ order });
  });

  async function verifyDevnetTx(
    signature: string,
    expectedAddresses: string[] = [],
  ): Promise<{ ok: boolean; error?: string }> {
    const tx = await connection.getParsedTransaction(signature, {
      maxSupportedTransactionVersion: 0,
      commitment: 'confirmed',
    });

    if (!tx) {
      const statusResp = await connection.getSignatureStatus(signature, {
        searchTransactionHistory: true,
      });
      if (!statusResp.value || statusResp.value.err) {
        return {
          ok: false,
          error:
            'No se pudo verificar la transacción en Solana Devnet todavía. Intenta nuevamente en unos segundos.',
        };
      }
      return { ok: true };
    }

    if (tx.meta?.err) {
      return { ok: false, error: 'La transacción falló en Solana Devnet.' };
    }

    if (expectedAddresses.length > 0) {
      const keys = tx.transaction.message.accountKeys.map((k) => String(k.pubkey.toBase58()));
      for (const addr of expectedAddresses) {
        if (!keys.includes(addr)) {
          return {
            ok: false,
            error: `La transacción en Devnet no corresponde a la cuenta esperada (${addr}).`,
          };
        }
      }
    }

    return { ok: true };
  }

  app.post('/api/orders/:id/deposit', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }

    const { signature, buyerPubkey, mode, escrowProgramId, escrowPda, orderSeed } = req.body as {
      signature?: string;
      buyerPubkey?: string;
      mode: 'devnet' | 'simulated';
      escrowProgramId?: string;
      escrowPda?: string;
      orderSeed?: number;
    };

    const now = new Date().toISOString();

    if (mode === 'simulated') {
      order.status = 'ESCROW_FUNDED';
      order.buyerPubkey = buyerPubkey || order.buyerPubkey;
      order.depositSignature = null;
      order.onChainVerified = false;
      order.isSimulatedTx = true;
      order.timeline.push({
        step: 'ESCROW_FUNDED',
        label: 'Depósito simulado en flujo de demostración (sin transacción Devnet)',
        timestamp: now,
        note: 'Modo de respaldo sin saldo Devnet.',
      });
      saveDatabase(db);
      res.json({ order });
      return;
    }

    if (!signature) {
      res.status(400).json({ error: 'Se requiere firma de transacción Solana Devnet.' });
      return;
    }

    try {
      const expectedKeys: string[] = [];
      if (escrowProgramId && escrowPda) {
        expectedKeys.push(escrowProgramId, escrowPda);
      }
      const check = await verifyDevnetTx(signature, expectedKeys);
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }

      order.status = 'ESCROW_FUNDED';
      order.buyerPubkey = buyerPubkey || order.buyerPubkey;
      order.depositSignature = signature;
      order.onChainVerified = true;
      order.isSimulatedTx = false;

      if (escrowProgramId && escrowPda) {
        order.escrowProgramId = escrowProgramId;
        order.escrowPda = escrowPda;
        order.orderSeed = typeof orderSeed === 'number' ? orderSeed : null;
        order.timeline.push({
          step: 'ESCROW_FUNDED',
          label: `Fondos (${order.amountSol} SOL) bloqueados en Smart Contract Anchor PDA`,
          timestamp: now,
          txSignature: signature,
        });
      } else {
        order.timeline.push({
          step: 'ESCROW_FUNDED',
          label: `Fondos (${order.amountSol} SOL) verificados en Bóveda Escrow Devnet`,
          timestamp: now,
          txSignature: signature,
        });
      }

      saveDatabase(db);
      res.json({ order });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Error verificando transacción en Devnet',
      });
    }
  });

  function anchorDiscriminatorServer(ixName: string): Buffer {
    return crypto.createHash('sha256').update(`global:${ixName}`).digest().subarray(0, 8);
  }

  function encodeBorshString(value: string): Buffer {
    const utf8 = Buffer.from(value, 'utf8');
    const len = Buffer.alloc(4);
    len.writeUInt32LE(utf8.length, 0);
    return Buffer.concat([len, utf8]);
  }

  async function sendAnchorSellerInstruction(params: {
    order: ServerOrder;
    ixName: 'accept_order' | 'mark_delivered';
    data: Buffer;
  }): Promise<
    | { ok: true; signature: string }
    | { ok: false; status: number; needsSellerGas?: boolean; sellerPubkey?: string; error: string }
  > {
    const { order, ixName, data } = params;
    if (!order.escrowProgramId || !order.escrowPda) {
      return { ok: false, status: 400, error: 'La orden no tiene PDA Anchor asociada.' };
    }
    const sellerKp = db.sellerKeypairs[order.sellerId];
    if (!sellerKp || sellerKp.publicKey.toBase58() !== order.sellerPubkey) {
      return {
        ok: false,
        status: 400,
        error: 'No se encontró la clave firmante del vendedor para esta orden en Devnet.',
      };
    }

    let feePayerKp: Keypair | null = null;
    const sellerBalance = Number(
      await connection.getBalance(sellerKp.publicKey, 'confirmed'),
    );
    if (sellerBalance >= 10_000) {
      feePayerKp = sellerKp;
    } else {
      const vaultBalance = Number(
        await connection.getBalance(db.escrowVault.publicKey, 'confirmed'),
      );
      if (vaultBalance >= 10_000) {
        feePayerKp = db.escrowVault;
      } else {
        try {
          const airdropSig = await connection.requestAirdrop(
            sellerKp.publicKey,
            Math.round(0.05 * LAMPORTS_PER_SOL),
          );
          const latest = await connection.getLatestBlockhash('confirmed');
          await connection.confirmTransaction(
            {
              signature: airdropSig,
              blockhash: latest.blockhash,
              lastValidBlockHeight: latest.lastValidBlockHeight,
            },
            'confirmed',
          );
          feePayerKp = sellerKp;
        } catch {
          return {
            ok: false,
            status: 402,
            needsSellerGas: true,
            sellerPubkey: order.sellerPubkey,
            error:
              `La wallet del vendedor (${order.sellerPubkey}) necesita ~0.01 SOL en Devnet para pagar la comisión de la firma "${ixName}" (el faucet público está saturado). Puedes enviarle 0.01 SOL desde tu wallet conectada.`,
          };
        }
      }
    }

    const ix = new TransactionInstruction({
      programId: new PublicKey(order.escrowProgramId),
      keys: [
        { pubkey: new PublicKey(order.escrowPda), isSigner: false, isWritable: true },
        { pubkey: sellerKp.publicKey, isSigner: true, isWritable: false },
      ],
      data,
    });

    const tx = new Transaction({ feePayer: feePayerKp.publicKey }).add(ix);
    const signers =
      feePayerKp.publicKey.equals(sellerKp.publicKey) ? [sellerKp] : [feePayerKp, sellerKp];

    const signature = await sendAndConfirmTransaction(connection, tx, signers, {
      commitment: 'confirmed',
    });
    return { ok: true, signature };
  }

  app.post('/api/orders/:id/seller-accept', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (order.status !== 'ESCROW_FUNDED') {
      res.status(400).json({
        error: 'La orden debe tener fondos en custodia (Funded) antes de aceptarse.',
      });
      return;
    }

    let acceptSig: string | null = null;
    if (order.escrowProgramId && order.escrowPda) {
      try {
        const result = await sendAnchorSellerInstruction({
          order,
          ixName: 'accept_order',
          data: anchorDiscriminatorServer('accept_order'),
        });
        if (!result.ok) {
          res.status(result.status).json({
            error: result.error,
            needsSellerGas: result.needsSellerGas,
            sellerPubkey: result.sellerPubkey,
          });
          return;
        }
        acceptSig = result.signature;
      } catch (err) {
        res.status(500).json({
          error: `Error ejecutando accept_order en el Smart Contract Anchor: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    const now = new Date().toISOString();
    order.status = 'SELLER_ACCEPTED';
    order.acceptSignature = acceptSig;
    order.timeline.push({
      step: 'SELLER_ACCEPTED',
      label: acceptSig
        ? `${order.sellerName} firmó accept_order en el Smart Contract Anchor (Devnet)`
        : `${order.sellerName} aceptó la orden y está preparando el paquete`,
      timestamp: now,
      txSignature: acceptSig,
    });
    saveDatabase(db);
    res.json({ order });
  });

  app.post('/api/orders/:id/deliver', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (order.status !== 'SELLER_ACCEPTED') {
      res.status(400).json({
        error: 'El vendedor debe aceptar primero la orden antes de registrar la entrega.',
      });
      return;
    }

    const { trackingCode, note, imageUrl } = req.body as {
      trackingCode?: string;
      note?: string;
      imageUrl?: string;
    };

    const cleanTracking = (
      trackingCode || `BOL-${Math.floor(10000 + Math.random() * 90000)}`
    ).trim();
    if (!cleanTracking) {
      res.status(400).json({ error: 'El código de seguimiento no puede estar vacío.' });
      return;
    }
    if (Buffer.byteLength(cleanTracking, 'utf8') > 32) {
      res.status(400).json({
        error: 'El código de seguimiento no puede superar los 32 bytes.',
      });
      return;
    }

    let deliverSig: string | null = null;
    if (order.escrowProgramId && order.escrowPda) {
      try {
        const data = Buffer.concat([
          anchorDiscriminatorServer('mark_delivered'),
          encodeBorshString(cleanTracking),
        ]);
        const result = await sendAnchorSellerInstruction({
          order,
          ixName: 'mark_delivered',
          data,
        });
        if (!result.ok) {
          res.status(result.status).json({
            error: result.error,
            needsSellerGas: result.needsSellerGas,
            sellerPubkey: result.sellerPubkey,
          });
          return;
        }
        deliverSig = result.signature;
      } catch (err) {
        res.status(500).json({
          error: `Error ejecutando mark_delivered en el Smart Contract Anchor: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    const now = new Date().toISOString();

    order.deliveryEvidence = {
      trackingCode: cleanTracking,
      note:
        note ||
        'Paquete sellado entregado en puerta con comprobante fotográfico (evidencia de demostración).',
      imageUrl: imageUrl || '/src/assets/images/delivery_evidence_demo_1795888216359.jpg',
      submittedAt: now,
    };
    order.status = 'DELIVERED_PENDING_CONFIRMATION';
    order.deliverSignature = deliverSig;
    order.timeline.push({
      step: 'DELIVERED',
      label: deliverSig
        ? `Entrega registrada on-chain con mark_delivered (${cleanTracking})`
        : `Entrega marcada con evidencia (${cleanTracking})`,
      timestamp: now,
      txSignature: deliverSig,
      note: 'Esperando confirmación del comprador para liberar fondos.',
    });
    saveDatabase(db);
    res.json({ order });
  });

  app.post('/api/orders/:id/confirm-release', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (order.status !== 'DELIVERED_PENDING_CONFIRMATION') {
      res.status(400).json({
        error: 'La orden aún no tiene entrega registrada para liberar fondos.',
      });
      return;
    }

    const now = new Date().toISOString();
    const bodySig = String((req.body as { signature?: unknown })?.signature ?? '').trim();

    if (order.escrowProgramId && order.escrowPda) {
      if (!bodySig) {
        res.status(400).json({
          error:
            'Esta orden usa el Smart Contract Anchor PDA. Firma confirm_release con tu wallet compradora para liberar los fondos.',
        });
        return;
      }
      try {
        const check = await verifyDevnetTx(bodySig, [order.escrowProgramId, order.escrowPda]);
        if (!check.ok) {
          res.status(400).json({ error: check.error });
          return;
        }
        order.status = 'FUNDS_RELEASED';
        order.releaseSignature = bodySig;
        order.timeline.push({
          step: 'FUNDS_RELEASED',
          label: `Smart Contract Anchor liberó ${order.amountSol} SOL de la PDA al vendedor en Devnet`,
          timestamp: now,
          txSignature: bodySig,
        });
        const sellerObj = db.sellers.find((s) => s.id === order.sellerId);
        if (sellerObj) sellerObj.completedSalesDemo += 1;
        saveDatabase(db);
        res.json({ order });
        return;
      } catch (err) {
        res.status(500).json({
          error: `Error verificando confirmación Anchor en Devnet: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    if (!order.isSimulatedTx && order.onChainVerified) {
      try {
        const vaultBalanceLamports = Number(
          await connection.getBalance(db.escrowVault.publicKey, 'confirmed'),
        );
        const requestedLamports = Math.round(order.amountSol * LAMPORTS_PER_SOL);
        const feeBuffer = 10000;
        const sendLamports = Math.min(
          requestedLamports,
          Math.max(0, vaultBalanceLamports - feeBuffer),
        );

        if (sendLamports <= 0) {
          res.status(400).json({
            error:
              'La bóveda de escrow en Devnet no tiene saldo suficiente para ejecutar la transferencia de liberación.',
          });
          return;
        }

        const tx = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: db.escrowVault.publicKey,
            toPubkey: new PublicKey(order.sellerPubkey),
            lamports: sendLamports,
          }),
        );
        const releaseSig = await sendAndConfirmTransaction(
          connection,
          tx,
          [db.escrowVault],
          { commitment: 'confirmed' },
        );

        order.status = 'FUNDS_RELEASED';
        order.releaseSignature = releaseSig;
        order.timeline.push({
          step: 'FUNDS_RELEASED',
          label: `Comprador confirmó recepción — ${Number((sendLamports / LAMPORTS_PER_SOL).toFixed(4))} SOL liberados al vendedor en Devnet`,
          timestamp: now,
          txSignature: releaseSig,
        });
        const sellerObj = db.sellers.find((s) => s.id === order.sellerId);
        if (sellerObj) sellerObj.completedSalesDemo += 1;
        saveDatabase(db);
        res.json({ order });
        return;
      } catch (err) {
        res.status(500).json({
          error: `Error enviando transacción de liberación en Solana Devnet: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    order.status = 'FUNDS_RELEASED';
    order.timeline.push({
      step: 'FUNDS_RELEASED',
      label: 'Comprador confirmó recepción — Fondos liberados (flujo simulado)',
      timestamp: now,
      note: 'Orden iniciada sin saldo real de Devnet.',
    });
    const sellerObj = db.sellers.find((s) => s.id === order.sellerId);
    if (sellerObj) sellerObj.completedSalesDemo += 1;
    saveDatabase(db);
    res.json({ order });
  });

  app.post('/api/orders/:id/refund', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (order.status === 'FUNDS_RELEASED' || order.status === 'REFUNDED') {
      res.status(400).json({ error: 'La orden ya fue cerrada.' });
      return;
    }

    const now = new Date().toISOString();
    const bodySig = String((req.body as { signature?: unknown })?.signature ?? '').trim();

    if (order.escrowProgramId && order.escrowPda) {
      if (!bodySig) {
        res.status(400).json({
          error:
            'Esta orden usa el Smart Contract Anchor PDA. Firma refund_buyer con tu wallet compradora para recuperar los fondos.',
        });
        return;
      }
      try {
        const check = await verifyDevnetTx(bodySig, [order.escrowProgramId, order.escrowPda]);
        if (!check.ok) {
          res.status(400).json({ error: check.error });
          return;
        }
        order.refundSignature = bodySig;
        order.status = 'REFUNDED';
        order.timeline.push({
          step: 'REFUNDED',
          label: 'Reembolso ejecutado desde Smart Contract Anchor PDA al comprador en Devnet',
          timestamp: now,
          txSignature: bodySig,
        });
        saveDatabase(db);
        res.json({ order });
        return;
      } catch (err) {
        res.status(500).json({
          error: `Error verificando reembolso Anchor en Devnet: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    if (!order.isSimulatedTx && order.onChainVerified && order.buyerPubkey) {
      try {
        const buyerPk = new PublicKey(order.buyerPubkey);
        const vaultBalanceLamports = Number(
          await connection.getBalance(db.escrowVault.publicKey, 'confirmed'),
        );
        const requestedLamports = Math.round(order.amountSol * LAMPORTS_PER_SOL);
        const sendLamports = Math.min(
          requestedLamports,
          Math.max(0, vaultBalanceLamports - 10000),
        );
        if (sendLamports > 0) {
          const tx = new Transaction().add(
            SystemProgram.transfer({
              fromPubkey: db.escrowVault.publicKey,
              toPubkey: buyerPk,
              lamports: sendLamports,
            }),
          );
          const refundSig = await sendAndConfirmTransaction(
            connection,
            tx,
            [db.escrowVault],
            { commitment: 'confirmed' },
          );
          order.refundSignature = refundSig;
          order.status = 'REFUNDED';
          order.timeline.push({
            step: 'REFUNDED',
            label: 'Reembolso ejecutado desde Bóveda Escrow Devnet al comprador',
            timestamp: now,
            txSignature: refundSig,
          });
          saveDatabase(db);
          res.json({ order });
          return;
        }
      } catch (err) {
        res.status(500).json({
          error: `Error ejecutando reembolso en Devnet: ${err instanceof Error ? err.message : String(err)}`,
        });
        return;
      }
    }

    order.status = 'REFUNDED';
    order.timeline.push({
      step: 'REFUNDED',
      label: 'Orden cancelada y reembolsada en flujo de demostración',
      timestamp: now,
    });
    saveDatabase(db);
    res.json({ order });
  });

  app.post('/api/orders/:id/dispute', (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (
      order.status !== 'ESCROW_FUNDED' &&
      order.status !== 'SELLER_ACCEPTED' &&
      order.status !== 'DELIVERED_PENDING_CONFIRMATION'
    ) {
      res.status(400).json({
        error: 'Solo puedes abrir un reclamo mientras el pago esté retenido en Escrow.',
      });
      return;
    }
    const { reason, openedBy } = req.body as { reason?: string; openedBy?: string };
    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      res.status(400).json({ error: 'Describe el motivo del reclamo.' });
      return;
    }

    const now = new Date().toISOString();
    order.status = 'DISPUTED';
    order.dispute = {
      reason: cleanReason,
      openedBy: openedBy || order.buyerName,
      openedAt: now,
      status: 'OPEN',
    };
    order.timeline.push({
      step: 'DISPUTED',
      label: `Reclamo abierto: "${cleanReason}" — liberación pausada para revisión`,
      timestamp: now,
    });
    pushNotificationForAll({
      type: 'dispute',
      title: `Disputa en pedido ${order.id}`,
      body: 'Desembolso pausado hasta resolución administrativa.',
      targetTab: 'orders',
    });
    addAuditLog(order.dispute.openedBy, 'buyer', 'Apertura de reclamo en Escrow', order.id);
    saveDatabase(db);
    res.json({ order, auditLogs: db.auditLogs });
  });

  app.post('/api/admin/orders/:id/resolve', async (req: Request, res: Response) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Orden no encontrada' });
      return;
    }
    if (order.status !== 'DISPUTED') {
      res.status(400).json({ error: 'La orden no está en estado de disputa.' });
      return;
    }
    const { decision, resolutionNote, actor } = req.body as {
      decision: 'release' | 'refund';
      resolutionNote?: string;
      actor?: string;
    };
    const now = new Date().toISOString();
    const note = resolutionNote?.trim() || (decision === 'release' ? 'Evidencia válida verificada por Admin.' : 'Reembolso aprobado tras revisión de disputa.');

    if (decision === 'release') {
      order.status = 'FUNDS_RELEASED';
      if (order.dispute) {
        order.dispute.status = 'RESOLVED_RELEASE';
        order.dispute.resolutionNote = note;
        order.dispute.resolvedAt = now;
      }
      order.timeline.push({
        step: 'FUNDS_RELEASED',
        label: `Disputa resuelta a favor del vendedor — ${note}`,
        timestamp: now,
      });
      const sellerObj = db.sellers.find((s) => s.id === order.sellerId);
      if (sellerObj) sellerObj.completedSalesDemo += 1;
    } else {
      order.status = 'REFUNDED';
      if (order.dispute) {
        order.dispute.status = 'RESOLVED_REFUND';
        order.dispute.resolutionNote = note;
        order.dispute.resolvedAt = now;
      }
      order.timeline.push({
        step: 'REFUNDED',
        label: `Disputa resuelta con reembolso al comprador — ${note}`,
        timestamp: now,
      });
    }

    addAuditLog(
      actor || 'Administrador',
      'admin',
      decision === 'release' ? 'Resolución disputa: Liberar a vendedor' : 'Resolución disputa: Reembolso a comprador',
      order.id,
    );
    saveDatabase(db);
    res.json({ order, auditLogs: db.auditLogs });
  });

  app.post('/api/reports', (req: Request, res: Response) => {
    const { targetType, targetId, targetTitle, reason, reporterHandle } = req.body as {
      targetType: 'product' | 'reel' | 'seller';
      targetId: string;
      targetTitle: string;
      reason: string;
      reporterHandle?: string;
    };
    if (!reason?.trim()) {
      res.status(400).json({ error: 'Indica el motivo del reporte.' });
      return;
    }
    const report: ServerModerationReport = {
      id: `rep-${Date.now()}`,
      targetType,
      targetId,
      targetTitle,
      reason: reason.trim(),
      reporterHandle: reporterHandle || '@usuario',
      status: 'open',
      createdAt: new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }),
    };
    db.reports.unshift(report);
    addAuditLog(report.reporterHandle, 'buyer', `Reporte (${targetType})`, targetTitle);
    saveDatabase(db);
    res.status(201).json({ report, reports: db.reports });
  });

  app.post('/api/admin/reports/:id', (req: Request, res: Response) => {
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: 'Reporte no encontrado' });
      return;
    }
    const { status, hideContent, actor } = req.body as {
      status: 'resolved' | 'dismissed';
      hideContent?: boolean;
      actor?: string;
    };
    report.status = status;
    if (hideContent && report.targetType === 'product') {
      const prod = db.products.find((p) => p.id === report.targetId);
      if (prod) prod.isActive = false;
    }
    if (hideContent && report.targetType === 'reel') {
      const reel = db.reels.find((r) => r.id === report.targetId);
      if (reel) reel.isHidden = true;
    }
    addAuditLog(
      actor || 'Administrador',
      'admin',
      `Moderación reporte (${status}${hideContent ? ' + retiro de contenido' : ''})`,
      report.targetTitle,
    );
    saveDatabase(db);
    res.json({ report, reports: db.reports, products: db.products, reels: db.reels, auditLogs: db.auditLogs });
  });

  app.post('/api/admin/sellers/:id/toggle-suspend', (req: Request, res: Response) => {
    const seller = db.sellers.find((s) => s.id === req.params.id);
    if (!seller) {
      res.status(404).json({ error: 'Tienda no encontrada' });
      return;
    }
    const { actor } = req.body as { actor?: string };
    seller.suspended = !seller.suspended;
    addAuditLog(
      actor || 'Administrador',
      'admin',
      seller.suspended ? 'Suspensión temporal de tienda' : 'Rehabilitación de tienda',
      seller.name,
    );
    saveDatabase(db);
    res.json({ seller, sellers: db.sellers, auditLogs: db.auditLogs });
  });

  app.post('/api/admin/settings', (req: Request, res: Response) => {
    const body = req.body as Partial<ServerPlatformSettings> & { actor?: string };
    if (typeof body.escrowFeePercent === 'number') {
      db.platformSettings.escrowFeePercent = Math.max(0, Math.min(15, body.escrowFeePercent));
    }
    if (typeof body.confirmationWindowHours === 'number') {
      db.platformSettings.confirmationWindowHours = Math.max(12, Math.min(240, body.confirmationWindowHours));
    }
    if (typeof body.requireDeliveryEvidence === 'boolean') {
      db.platformSettings.requireDeliveryEvidence = body.requireDeliveryEvidence;
    }
    addAuditLog(
      body.actor || 'Administrador',
      'admin',
      'Actualización de configuración de plataforma',
      `Comisión ${db.platformSettings.escrowFeePercent}% · Plazo ${db.platformSettings.confirmationWindowHours}h`,
    );
    saveDatabase(db);
    res.json({ platformSettings: db.platformSettings, auditLogs: db.auditLogs });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`conect comerce server running on http://0.0.0.0:${PORT}`);
    console.log(`Solana Devnet Escrow Vault: ${db.escrowVault.publicKey.toBase58()}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start conect comerce server:', err);
  process.exit(1);
});
