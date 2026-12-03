import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  MessageCircle,
  PackageCheck,
  Radio,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { AppNotification, AppTab } from '../types';

interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

export function NotificationsDrawer({
  isOpen,
  notifications,
  onClose,
  onMarkAllRead,
  onNavigateTab,
}: NotificationsDrawerProps) {
  const [prefs, setPrefs] = useState({
    orders: true,
    messages: true,
    live: true,
  });

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'live':
        return <Radio className="w-4 h-4 text-[#10B981]" />;
      case 'message':
        return <MessageCircle className="w-4 h-4 text-sky-400" />;
      case 'dispute':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'payment':
        return <ShieldCheck className="w-4 h-4 text-[#10B981]" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-zinc-300" />;
      default:
        return <PackageCheck className="w-4 h-4 text-[#10B981]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-drawer-title"
    >
      <div className="w-full max-w-md bg-[#0D1B22] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#10B981]" />
            <div>
              <h2 id="notifications-drawer-title" className="text-base font-bold text-white">
                Notificaciones
              </h2>
              <p className="text-xs text-zinc-400 tabular-nums">
                {unreadCount} sin leer
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-[#10B981] inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Marcar leídas
              </button>
            )}
            <button
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5"
              aria-label="Cerrar notificaciones"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/10">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-400">
              No tienes avisos recientes.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  if (n.targetTab) {
                    onNavigateTab(n.targetTab);
                    onClose();
                  }
                }}
                className={`w-full p-4 text-left flex items-start gap-3 transition-colors hover:bg-white/[0.04] ${
                  n.read ? 'opacity-75' : 'bg-[#071014]/60'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-[#071014] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  {renderIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">
                      {n.title}
                    </span>
                    <span className="text-[11px] text-zinc-500 shrink-0 tabular-nums">
                      {n.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{n.body}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Notification preferences (§17) */}
        <div className="p-5 border-t border-white/10 bg-[#071014] space-y-3 shrink-0">
          <div className="text-xs font-semibold text-white">Preferencias de avisos</div>
          <div className="space-y-2 text-xs text-zinc-300">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Pedidos, evidencia y liberación Escrow</span>
              <input
                type="checkbox"
                checked={prefs.orders}
                onChange={(e) => setPrefs((p) => ({ ...p, orders: e.target.checked }))}
                className="accent-[#10B981]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Mensajes directos comprador-vendedor</span>
              <input
                type="checkbox"
                checked={prefs.messages}
                onChange={(e) => setPrefs((p) => ({ ...p, messages: e.target.checked }))}
                className="accent-[#10B981]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Transmisiones Live Shopping de tiendas seguidas</span>
              <input
                type="checkbox"
                checked={prefs.live}
                onChange={(e) => setPrefs((p) => ({ ...p, live: e.target.checked }))}
                className="accent-[#10B981]"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
