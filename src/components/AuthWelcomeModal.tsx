import { useState } from 'react';
import { ArrowRight, Check, Radio, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { UserAccount, UserRole } from '../types';
import { BrandMark } from './BrandMark';

interface AuthWelcomeModalProps {
  isOpen: boolean;
  canDismiss: boolean;
  initialAccount: UserAccount | null;
  existingUsers?: UserAccount[];
  onCompleteAuth: (account: UserAccount) => Promise<void> | void;
  onClose?: () => void;
}

const INTEREST_OPTIONS = [
  'Textiles',
  'Café y Origen',
  'Cuero',
  'Cerámica',
  'Joyería',
];

const CITIES = ['La Paz', 'Santa Cruz', 'Cochabamba', 'El Alto', 'Sucre'];

export function AuthWelcomeModal({
  isOpen,
  canDismiss,
  initialAccount,
  existingUsers = [],
  onCompleteAuth,
  onClose,
}: AuthWelcomeModalProps) {
  const [name, setName] = useState(initialAccount?.name || '');
  const [handle, setHandle] = useState(initialAccount?.handle || '');
  const [city, setCity] = useState(initialAccount?.city || 'La Paz');
  const [role, setRole] = useState<UserRole>(initialAccount?.role || 'buyer');
  const [interests, setInterests] = useState<string[]>(
    initialAccount?.interests || ['Textiles', 'Café y Origen'],
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const makeInitials = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'US';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const submitAccount = async (account: UserAccount) => {
    setSubmitting(true);
    try {
      await onCompleteAuth(account);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Camila Rojas';
    const rawHandle = handle.trim() || cleanName.toLowerCase().replace(/\s+/g, '');
    const cleanHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    void submitAccount({
      id: `user-${Date.now()}`,
      name: cleanName,
      handle: cleanHandle,
      city,
      role,
      interests: interests.length > 0 ? interests : INTEREST_OPTIONS,
      avatarInitials: makeInitials(cleanName),
    });
  };

  const handleQuickDemo = () => {
    void submitAccount({
      id: 'user-demo-sofia',
      name: 'Sofía Mendoza',
      handle: '@sofia_m',
      city: 'La Paz',
      role: 'buyer',
      interests: ['Textiles', 'Café y Origen', 'Joyería'],
      avatarInitials: 'SM',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071014] overflow-y-auto flex items-center justify-center p-4 sm:p-6 lg:p-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-welcome-title"
    >
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Editorial Brand & Value Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-3">
              <BrandMark className="w-12 h-12" />
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                Comercio Conect
              </span>
            </div>
            {canDismiss && onClose && (
              <button
                onClick={onClose}
                className="text-xs font-medium text-zinc-400 hover:text-white underline"
              >
                Volver al feed
              </button>
            )}
          </div>

          <div className="space-y-3">
            <h1
              id="auth-welcome-title"
              className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.12] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Descubre tiendas en video, suscríbete y compra con custodia Solana.
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Entra con tu cuenta de usuario, sigue a creadores bolivianos en tu feed{' '}
              <strong className="text-zinc-200">Siguiendo</strong>, explora otros productos o compra en vivo con Escrow en Devnet.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/10 text-sm text-zinc-300">
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
              <span>
                <strong className="text-white">Feed personalizado y Suscripciones:</strong>{' '}
                Sigue cualquier comercio con un toque y mira sus lanzamientos en tu pestaña{' '}
                <em>Siguiendo</em>.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Radio className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
              <span>
                <strong className="text-white">Live Shopping 1-Tap:</strong>{' '}
                Salas interactivas con producto fijado y catálogo completo.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
              <span>
                <strong className="text-white">Escrow en Solana Devnet:</strong>{' '}
                Los fondos se retienen hasta que confirmes la entrega con evidencia.
              </span>
            </div>
          </div>
        </div>

        {/* Right Sign-In / Create Account Card */}
        <div className="lg:col-span-6 p-6 sm:p-7 rounded-2xl bg-[#0D1B22] border border-white/15 shadow-2xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-white">
              {initialAccount ? 'Cambiar o crear cuenta' : 'Entra con tu cuenta'}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Crea un perfil al instante para probar suscripciones, comentarios, chats y compras.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1" htmlFor="auth-name">
                  Tu nombre
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!handle || handle.startsWith('@')) {
                      const slug = val.toLowerCase().replace(/[^a-z0-9]/g, '');
                      setHandle(slug ? `@${slug}` : '');
                    }
                  }}
                  placeholder="Ej. Mateo Vargas"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1" htmlFor="auth-handle">
                  Usuario
                </label>
                <input
                  id="auth-handle"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@mateovargas"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#10B981]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1" htmlFor="auth-city">
                  Ciudad
                </label>
                <select
                  id="auth-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071014] border border-white/15 text-sm text-white focus:outline-none focus:border-[#10B981]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="block text-xs font-medium text-zinc-300 mb-1">
                  Modo de uso
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#071014] border border-white/15">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                      role === 'buyer'
                        ? 'bg-white text-[#071014]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Comprador
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                      role === 'seller'
                        ? 'bg-[#10B981] text-[#071014]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Vendedor
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-300 mb-2">
                Personaliza tu feed inicial
              </div>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((cat) => {
                  const selected = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleInterest(cat)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${
                        selected
                          ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                          : 'bg-[#071014] border-white/15 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-[#071014] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{submitting ? 'Cargando tu feed…' : 'Entrar y ver mi feed'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 space-y-2">
            {existingUsers.length > 0 ? (
              <>
                <div className="text-[11px] font-medium text-zinc-400">
                  Cuentas guardadas (acceso rápido):
                </div>
                <div className="flex flex-wrap gap-2">
                  {existingUsers.slice(0, 4).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitAccount(u)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[#10B981]" />
                      {u.name} ({u.handle})
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleQuickDemo}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <UserCheck className="w-4 h-4 text-[#10B981]" />
                Acceso rápido con cuenta demo (Sofía Mendoza · @sofia_m)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
