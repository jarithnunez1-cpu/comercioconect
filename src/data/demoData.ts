import type { LiveChatMessage, Product, Seller, VideoReel } from '../types';

// Valor referencial de demostración para la hackathon (no es cotización real de mercado)
export const BS_PER_SOL_DEMO = 1050;

export function bsToSolDemo(bs: number): number {
  return Number((bs / BS_PER_SOL_DEMO).toFixed(4));
}

export const DELIVERY_EVIDENCE_PHOTO =
  '/src/assets/images/delivery_evidence_demo_1795888216359.jpg';

export const LIVE_SHOWROOM_IMAGE =
  '/src/assets/images/live_showroom_joyeria_1795888215602.jpg';

export const DEMO_SELLERS: Seller[] = [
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
    devnetPubkey: '7xKpDemoSellerTextil11111111111111111111111',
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
    devnetPubkey: '8yMqDemoSellerCafe2222222222222222222222222',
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
    devnetPubkey: '9zNrDemoSellerCuero333333333333333333333333',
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
    devnetPubkey: '4wPsDemoSellerCeramica444444444444444444444',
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
    devnetPubkey: '5tQvDemoSellerJoyas555555555555555555555555',
    isDemoVerified: true,
  },
];

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'prod-poncho',
    sellerId: 'seller-textil',
    title: 'Poncho Telar Baby Alpaca Terracota',
    category: 'Textiles',
    priceBs: 420,
    priceSolDemo: bsToSolDemo(420),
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
    priceSolDemo: bsToSolDemo(165),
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
    priceSolDemo: bsToSolDemo(105),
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
    priceSolDemo: bsToSolDemo(189),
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
    priceSolDemo: bsToSolDemo(350),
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
    priceSolDemo: bsToSolDemo(135),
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
    priceSolDemo: bsToSolDemo(140),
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
    priceSolDemo: bsToSolDemo(115),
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
    priceSolDemo: bsToSolDemo(315),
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
    priceSolDemo: bsToSolDemo(270),
    stock: 6,
    variants: ['Cadena 45 cm', 'Cadena 50 cm'],
    description:
      'Dije facetado en corte gota con engaste artesanal en plata 925 pulida a mano.',
    shippingNote: 'Envío asegurado a todo el país con seguimiento Escrow.',
    imageUrl: '/src/assets/images/live_showroom_joyeria_1795888215602.jpg',
  },
];

export const DEMO_REELS: VideoReel[] = [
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

export const INITIAL_LIVE_CHAT: LiveChatMessage[] = [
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
  {
    id: 'lc-4',
    author: "Maria's Joyas",
    text: 'Aceptamos tu orden al instante y los fondos quedan retenidos hasta que recibas la caja.',
    isSeller: true,
    isDemo: true,
    timestamp: '19:42',
  },
];

export const SIMULATED_LIVE_CHAT_QUEUE: Array<{ author: string; text: string }> = [
  { author: 'Andrea P.', text: 'Acabo de ver el corte bicolora de la piedra, se nota natural.' },
  { author: 'Fabián Q.', text: '¿Puedo pagar usando Phantom en Devnet?' },
  { author: 'Sofía G.', text: 'Me encanta que no liberan el pago hasta mostrar evidencia de entrega.' },
  { author: 'Luis T.', text: '¿Tienen stock en talla 7 todavía?' },
];

export const INITIAL_CHAT_THREADS = [
  {
    id: 'chat-textil',
    sellerId: 'seller-textil',
    lastMessageAt: '10:14',
    unreadCount: 1,
    messages: [
      {
        id: 'm-1',
        sender: 'buyer' as const,
        text: 'Hola, ¿el Poncho Baby Alpaca Terracota tiene envío hoy a Cochabamba?',
        timestamp: '10:12',
      },
      {
        id: 'm-2',
        sender: 'seller' as const,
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
        sender: 'buyer' as const,
        text: 'Vi el anillo de bolivianita en el Live, ¿queda talla 7?',
        timestamp: 'Ayer',
      },
      {
        id: 'm-4',
        sender: 'seller' as const,
        text: 'Sí, tenemos 2 unidades disponibles en talla 7. Puedes reservar con Comprar 1-Tap.',
        timestamp: 'Ayer',
      },
    ],
  },
  {
    id: 'chat-cafe',
    sellerId: 'seller-cafe',
    lastMessageAt: 'Ayer',
    unreadCount: 0,
    messages: [
      {
        id: 'm-5',
        sender: 'seller' as const,
        text: 'Tu pedido FC-DEMO-1042 fue entregado en portería con sello intacto.',
        timestamp: 'Ayer',
      },
    ],
  },
];
