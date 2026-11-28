import { useState } from 'react';
import { CreditCard, ImagePlus, PackagePlus, Radio, X } from 'lucide-react';
import type { Product, Seller } from '../types';
import { bsToSolDemo } from '../data/demoData';

interface SellActionModalProps {
  isOpen: boolean;
  sellers: Seller[];
  products: Product[];
  onClose: () => void;
  onStartLiveRoom: (config: {
    sellerId: string;
    productId: string;
    title: string;
  }) => Promise<void> | void;
  onCreateDemoProduct: (input: {
    sellerId: string;
    title: string;
    category: string;
    priceBs: number;
    variant: string;
    description: string;
    imageUrl?: string;
    videoUrl?: string;
  }) => Promise<void> | void;
  onQuickEscrowOffer: (product: Product) => void;
}

export function SellActionModal({
  isOpen,
  sellers,
  products,
  onClose,
  onStartLiveRoom,
  onCreateDemoProduct,
  onQuickEscrowOffer,
}: SellActionModalProps) {
  const [mode, setMode] = useState<'menu' | 'publish' | 'live' | 'quick-offer'>('menu');
  const [sellerId, setSellerId] = useState(sellers[0]?.id || 'seller-textil');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Textiles');
  const [priceBs, setPriceBs] = useState('250');
  const [variant, setVariant] = useState('Edición Artesanal');
  const [description, setDescription] = useState('');
  const [mediaPreview, setMediaPreview] = useState<{
    imageUrl?: string;
    videoUrl?: string;
    fileName?: string;
  }>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [liveSellerId, setLiveSellerId] = useState('seller-joyas');
  const [liveProductId, setLiveProductId] = useState('prod-anillo');
  const [liveTitle, setLiveTitle] = useState('Showroom Joyería Plata 925 y Bolivianita');

  if (!isOpen) return null;

  const handleClose = () => {
    setMode('menu');
    setUploadError(null);
    onClose();
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    if (!file) return;
    if (file.size > 9 * 1024 * 1024) {
      setUploadError('El archivo supera 9 MB. Elige una imagen o clip corto más ligero.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type.startsWith('video/')) {
        setMediaPreview({ videoUrl: result, fileName: file.name });
      } else {
        setMediaPreview({ imageUrl: result, fileName: file.name });
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const numericBs = Math.max(10, Number(priceBs) || 150);
      await onCreateDemoProduct({
        sellerId,
        title: title.trim() || 'Artículo Artesanal Demo',
        category,
        priceBs: numericBs,
        variant: variant.trim() || 'Estándar',
        description:
          description.trim() ||
          'Publicado desde el panel +Vender para demostración de Social Commerce y Escrow.',
        imageUrl: mediaPreview.imageUrl,
        videoUrl: mediaPreview.videoUrl,
      });
      setTitle('');
      setDescription('');
      setMediaPreview({});
      setMode('menu');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchLive = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onStartLiveRoom({
        sellerId: liveSellerId,
        productId: liveProductId,
        title: liveTitle.trim() || 'Showroom en Vivo · Comercio Conect',
      });
      setMode('menu');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const sellerProductsForLive = products.filter((p) => p.sellerId === liveSellerId);
  const liveProductChoices =
    sellerProductsForLive.length > 0 ? sellerProductsForLive : products;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-modal-title"
    >
      <div className="w-full sm:max-w-md bg-[#0D1B22] border border-white/15 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <h2 id="sell-modal-title" className="text-base font-bold text-white">
            {mode === 'menu'
              ? 'Botón Central + Vender'
              : mode === 'live'
                ? 'Configurar Sala En Vivo'
                : mode === 'publish'
                  ? 'Publicar Producto y Reel'
                  : 'Cobro Rápido / Oferta Escrow'}
          </h2>
          <button
            onClick={handleClose}
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5"
            aria-label="Cerrar menú vender"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          {mode === 'menu' && (
            <div className="space-y-3">
              <button
                onClick={() => setMode('live')}
                className="w-full min-h-[58px] px-4 py-3 rounded-xl bg-[#071014] hover:bg-[#13252E] border border-white/10 flex items-center gap-3.5 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Transmitir en Vivo</div>
                  <div className="text-xs text-zinc-400">
                    Elige tienda, título y producto fijado para la sala Live Shopping
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode('publish')}
                className="w-full min-h-[58px] px-4 py-3 rounded-xl bg-[#071014] hover:bg-[#13252E] border border-white/10 flex items-center gap-3.5 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Publicar Producto</div>
                  <div className="text-xs text-zinc-400">
                    Sube foto o video real, guárdalo en catálogo y publícalo en el feed
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode('quick-offer')}
                className="w-full min-h-[58px] px-4 py-3 rounded-xl bg-[#071014] hover:bg-[#13252E] border border-white/10 flex items-center gap-3.5 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Cobro Rápido / Oferta</div>
                  <div className="text-xs text-zinc-400">
                    Lanza un checkout Escrow 1-Tap sobre cualquier producto
                  </div>
                </div>
              </button>
            </div>
          )}

          {mode === 'live' && (
            <form onSubmit={(e) => void handleLaunchLive(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Tienda anfitriona</label>
                <select
                  value={liveSellerId}
                  onChange={(e) => {
                    const nextSeller = e.target.value;
                    setLiveSellerId(nextSeller);
                    const firstProd = products.find((p) => p.sellerId === nextSeller);
                    if (firstProd) setLiveProductId(firstProd.id);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">Producto fijado en Live</label>
                <select
                  value={liveProductId}
                  onChange={(e) => setLiveProductId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                >
                  {liveProductChoices.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} · Bs {p.priceBs}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">Título de la sala</label>
                <input
                  type="text"
                  required
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('menu')}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#071014] text-sm font-bold"
                >
                  {submitting ? 'Abriendo sala…' : 'Iniciar sala En Vivo'}
                </button>
              </div>
            </form>
          )}

          {mode === 'publish' && (
            <form onSubmit={(e) => void handlePublish(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Comercio</label>
                <select
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">Nombre del producto</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Chaqueta Tejida Aguayo Moderno"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Categoría</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                  >
                    <option value="Textiles">Textiles</option>
                    <option value="Café y Origen">Café y Origen</option>
                    <option value="Cuero">Cuero</option>
                    <option value="Cerámica">Cerámica</option>
                    <option value="Joyería">Joyería</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">
                    Precio (Bs) · ≈ {bsToSolDemo(Number(priceBs) || 0)} SOL
                  </label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={priceBs}
                    onChange={(e) => setPriceBs(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">Variante principal</label>
                <input
                  type="text"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">
                  Foto o video corto del producto (opcional)
                </label>
                <label className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#071014] border border-dashed border-white/20 hover:border-[#10B981] flex items-center gap-2.5 cursor-pointer text-xs text-zinc-300">
                  <ImagePlus className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span className="truncate">
                    {mediaPreview.fileName || 'Subir imagen o video MP4 desde tu dispositivo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleMediaChange}
                    className="hidden"
                  />
                </label>
                {uploadError && (
                  <p className="text-[11px] text-red-300 mt-1">{uploadError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-zinc-300 mb-1">Descripción corta</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe materiales y envío..."
                  className="w-full px-3 py-2 rounded-xl bg-[#071014] border border-white/15 text-sm text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('menu')}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#071014] text-sm font-bold"
                >
                  {submitting ? 'Publicando…' : 'Publicar en catálogo y feed'}
                </button>
              </div>
            </form>
          )}

          {mode === 'quick-offer' && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">
                Elige un producto para iniciar un cobro rápido 1-Tap protegido con Escrow en Solana Devnet:
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {products.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      handleClose();
                      onQuickEscrowOffer(p);
                    }}
                    className="w-full p-3 rounded-xl bg-[#071014] hover:bg-[#13252E] border border-white/10 flex items-center justify-between gap-3 text-left"
                  >
                    <span className="text-xs font-semibold text-white truncate">{p.title}</span>
                    <span className="font-mono text-xs text-[#10B981] shrink-0 tabular-nums">
                      Bs {p.priceBs} · {p.priceSolDemo.toFixed(3)} SOL
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMode('menu')}
                className="w-full min-h-[40px] rounded-xl bg-white/5 text-xs font-semibold text-zinc-300"
              >
                Volver
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
