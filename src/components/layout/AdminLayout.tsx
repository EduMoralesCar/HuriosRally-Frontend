import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearToken, getRole } from "../../utils/token";
import {
  getReadNotificationIds,
  getStoredNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  syncFromBackendFeed,
  type AppNotification,
} from "../../api/realtimeSync";
import {
  IconBell,
  IconDashboard,
  IconLogOut,
  IconMenu,
  IconMessageSquare,
  IconPackage,
  IconReceipt,
  IconStar,
  IconStore,
  IconUser,
  IconX,
} from "../ui/Icons";

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  title,
  subtitle,
  headerActions,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const notifRef = useRef<HTMLDivElement>(null);

  const isAdmin = getRole() === "ADMINISTRADOR";
  const currentSearch = new URLSearchParams(location.search);
  const currentTab = currentSearch.get("tab");

  const refreshNotifs = () => {
    setNotifications(getStoredNotifications());
    setReadIds(getReadNotificationIds(true));
  };

  useEffect(() => {
    refreshNotifs();
    void syncFromBackendFeed();

    const onUpdate = () => refreshNotifs();
    window.addEventListener("hurios-realtime-updated", onUpdate);
    window.addEventListener("storage", onUpdate);
    const interval = window.setInterval(() => {
      void syncFromBackendFeed();
    }, 5000);

    return () => {
      window.removeEventListener("hurios-realtime-updated", onUpdate);
      window.removeEventListener("storage", onUpdate);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  const isActiveRoute = (path: string, tab?: string | null) => {
    if (path === "/admin-profile") {
      if (tab === "profile") {
        return location.pathname === "/admin-profile" && currentTab === "profile";
      }
      return location.pathname === "/admin-profile" && currentTab !== "profile";
    }
    return location.pathname === path;
  };

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("huriosRally_cart");
    navigate("/login");
  };

  const navOperacion = [
    {
      label: "Resumen comercial",
      to: "/admin-profile",
      active: isActiveRoute("/admin-profile", null),
      icon: <IconDashboard size={16} />,
    },
    {
      label: "Clasificador ML y WhatsApp",
      to: "/clasificador-ml",
      active: isActiveRoute("/clasificador-ml"),
      icon: <IconMessageSquare size={16} />,
    },
    {
      label: "Inventario y stock",
      to: "/inventario",
      active: isActiveRoute("/inventario"),
      icon: <IconPackage size={16} />,
    },
    {
      label: "Boletas y facturas",
      to: "/boletas-facturas",
      active: isActiveRoute("/boletas-facturas"),
      icon: <IconReceipt size={16} />,
    },
  ];

  const navAdministracion = [
    {
      label: "Reportes y perfil",
      to: "/admin-profile?tab=profile",
      active: isActiveRoute("/admin-profile", "profile"),
      icon: <IconUser size={16} />,
    },
    {
      label: "Ver tienda pública",
      to: "/products",
      active: false,
      icon: <IconStore size={16} />,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-4 border-b border-slate-200/80 flex items-center justify-between">
        <Link
          to="/"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 min-w-0"
        >
          <img
            src="/assets/imgs/logo.webp"
            alt="Hurios Rally"
            className="h-8 w-auto shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              Hurios Rally
            </p>
            <p className="font-mono-num text-[11px] text-slate-500 truncate">
              RUC 20492248933
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Cerrar menú lateral"
        >
          <IconX size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 mb-2 text-xs font-medium text-slate-500">
          Operación
        </p>
        <nav className="space-y-1">
          {navOperacion.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm transition-colors duration-150 ${
                item.active
                  ? "bg-[#EDF3FA] text-[#1E4068] font-medium border border-[#1E4068]/15"
                  : "text-slate-600 hover:bg-[#F6F7F9] hover:text-slate-900"
              }`}
            >
              <span
                className={
                  item.active ? "text-[#1E4068] shrink-0" : "text-slate-500 shrink-0"
                }
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </nav>

        <p className="px-3 mt-6 mb-2 text-xs font-medium text-slate-500">
          Administración
        </p>
        <nav className="space-y-1">
          {navAdministracion.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm transition-colors duration-150 ${
                item.active
                  ? "bg-[#EDF3FA] text-[#1E4068] font-medium border border-[#1E4068]/15"
                  : "text-slate-600 hover:bg-[#F6F7F9] hover:text-slate-900"
              }`}
            >
              <span
                className={
                  item.active ? "text-[#1E4068] shrink-0" : "text-slate-500 shrink-0"
                }
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-200/80 space-y-2">
        <div className="px-3 py-2 rounded-lg bg-[#F6F7F9] border border-slate-200/80 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#15803D] shrink-0" />
          <span className="font-mono-num text-[11px] text-slate-600 truncate">
            Bot +51 937 395 986
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm text-slate-600 hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors duration-150 cursor-pointer"
        >
          <IconLogOut size={16} />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-slate-900">
      {/* Sidebar Desktop Fijo */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Drawer Móvil */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full border-r border-slate-200 bg-white">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-9 w-9 rounded-lg border border-slate-200/80 bg-white text-slate-700 flex items-center justify-center cursor-pointer"
              aria-label="Abrir navegación"
            >
              <IconMenu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-medium text-slate-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notificaciones"
                className="h-9 px-2.5 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F6F7F9] text-slate-700 inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <IconBell size={16} />
                {unreadCount > 0 && (
                  <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-slate-200/80 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-200/80 bg-[#F6F7F9] flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Alertas operativas
                      </p>
                      <p className="font-mono-num text-[11px] text-slate-500">
                        Sincronización en vivo
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsAsRead(true)}
                        className="text-xs font-medium text-[#1E4068] hover:underline cursor-pointer"
                      >
                        Marcar leídas
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        Sin alertas recientes
                      </div>
                    ) : (
                      notifications.slice(0, 12).map((n) => {
                        const unread = !readIds.has(n.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationAsRead(n.id, true);
                              setNotifOpen(false);
                              navigate(
                                isAdmin ? n.linkAdmin || "/admin-profile" : n.linkClient || "/products"
                              );
                            }}
                            className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors duration-150 cursor-pointer ${
                              unread
                                ? "bg-[#EDF3FA]/60 hover:bg-[#EDF3FA]"
                                : "bg-white hover:bg-[#F6F7F9]"
                            }`}
                          >
                            <div className="mt-0.5 h-8 w-8 rounded-lg bg-[#EEF1F5] text-slate-600 flex items-center justify-center shrink-0">
                              {n.type === "NEW_SALE" ? (
                                <IconReceipt size={16} />
                              ) : n.type === "NEW_REVIEW" ? (
                                <IconStar size={16} />
                              ) : (
                                <IconPackage size={16} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {n.titleAdmin}
                                </p>
                                {unread && (
                                  <span className="w-2 h-2 rounded-full bg-[#1E4068] shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                                {n.messageAdmin}
                              </p>
                              <span className="font-mono-num text-[11px] text-slate-400 mt-1 block">
                                {n.createdAt}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
