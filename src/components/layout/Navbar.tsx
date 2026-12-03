import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import {
  AUTH_CHANGED_EVENT,
  clearToken,
  getToken,
  isAdminSession,
} from "../../utils/token";
import {
  getStoredNotifications,
  getReadNotificationIds,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  syncFromBackendFeed,
  type AppNotification,
} from "../../api/realtimeSync";
import { BrandLogo } from "../ui/BrandLogo";
import {
  IconArrowRight,
  IconBell,
  IconChevronDown,
  IconDashboard,
  IconLogOut,
  IconMenu,
  IconMessageSquare,
  IconPackage,
  IconReceipt,
  IconSearch,
  IconShoppingCart,
  IconStar,
  IconUser,
  IconX,
} from "../ui/Icons";

const categories = [
  { id: 1, name: "Motor" },
  { id: 2, name: "Neumáticos" },
  { id: 3, name: "Carrocería" },
  { id: 4, name: "Filtros" },
  { id: 5, name: "Suspensión" },
  { id: 6, name: "Frenos" },
  { id: 7, name: "Eléctrico" },
  { id: 8, name: "Accesorios" },
  { id: 9, name: "Transmisión" },
  { id: 10, name: "Lubricantes" },
];

const Navbar: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [liveToast, setLiveToast] = useState<AppNotification | null>(null);

  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const catsDropdownRef = useRef<HTMLDivElement>(null);
  const lastTopNotifIdRef = useRef<string | null>(null);
  const [, setAuthTick] = useState(0);

  const isAuthenticated = Boolean(getToken());
  const isAdmin = isAuthenticated && isAdminSession();

  useEffect(() => {
    const handleAuthChange = () => setAuthTick((v) => v + 1);
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
    window.addEventListener("storage", handleAuthChange);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, []);

  const refreshNotifications = useCallback(() => {
    const list = getStoredNotifications();
    const readSet = getReadNotificationIds(isAdmin);
    setNotifications(list);
    setReadIds(readSet);

    if (list.length > 0) {
      const newest = list[0];
      if (
        lastTopNotifIdRef.current &&
        lastTopNotifIdRef.current !== newest.id &&
        !readSet.has(newest.id)
      ) {
        setLiveToast(newest);
        setTimeout(() => {
          setLiveToast((prev) => (prev?.id === newest.id ? null : prev));
        }, 5500);
      }
      lastTopNotifIdRef.current = newest.id;
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshNotifications();
    void syncFromBackendFeed();

    const handleRealtimeEvent = () => refreshNotifications();
    const handleStorageEvent = () => refreshNotifications();

    window.addEventListener("hurios-realtime-updated", handleRealtimeEvent);
    window.addEventListener("storage", handleStorageEvent);

    const interval = setInterval(() => {
      if (!document.hidden) {
        void syncFromBackendFeed();
      }
    }, 15000);

    return () => {
      window.removeEventListener("hurios-realtime-updated", handleRealtimeEvent);
      window.removeEventListener("storage", handleStorageEvent);
      clearInterval(interval);
    };
  }, [refreshNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(event.target as Node)
      ) {
        setNotifDropdownOpen(false);
      }
      if (
        catsDropdownRef.current &&
        !catsDropdownRef.current.contains(event.target as Node)
      ) {
        setCatsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("huriosRally_cart");
    setUserDropdownOpen(false);
    setMenuOpen(false);
    navigate("/login");
  };

  const handleNotificationClick = (notif: AppNotification) => {
    markNotificationAsRead(notif.id, isAdmin);
    setNotifDropdownOpen(false);
    setLiveToast(null);
    const targetLink = isAdmin
      ? notif.linkAdmin || "/admin-profile"
      : notif.linkClient ||
        (notif.productId ? `/products?productId=${notif.productId}` : "/products");
    navigate(targetLink);
  };

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;
  const isNavActive = (path: string) => location.pathname === path;

  return (
    <header className="w-full site-header-bg text-[#f2f6fb] sticky top-0 z-50 border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4">
        {/* Logo HR HURIOS RALLY */}
        <Link to="/" className="shrink-0" aria-label="Inicio Hurios Rally">
          <BrandLogo />
        </Link>

        {/* Navegación Desktop centrada */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
          <Link
            to="/"
            className={`py-1.5 border-b-2 transition-colors duration-150 ${
              isNavActive("/")
                ? "text-white border-[#0a7cff]"
                : "text-[#d5dfeb] border-transparent hover:text-white hover:border-[#0a7cff]/45"
            }`}
          >
            Inicio
          </Link>

          <Link
            to="/products"
            className={`py-1.5 border-b-2 transition-colors duration-150 ${
              isNavActive("/products")
                ? "text-white border-[#0a7cff]"
                : "text-[#d5dfeb] border-transparent hover:text-white hover:border-[#0a7cff]/45"
            }`}
          >
            Productos
          </Link>

          <div className="relative" ref={catsDropdownRef}>
            <button
              type="button"
              onClick={() => setCatsOpen((v) => !v)}
              aria-expanded={catsOpen}
              className={`py-1.5 border-b-2 inline-flex items-center gap-1 transition-colors duration-150 cursor-pointer ${
                location.pathname.startsWith("/category")
                  ? "text-white border-[#0a7cff]"
                  : "text-[#d5dfeb] border-transparent hover:text-white"
              }`}
            >
              Categorías
              <IconChevronDown size={15} />
            </button>

            {catsOpen && (
              <div className="absolute top-full left-0 mt-2 w-52 bg-[#081220] border border-[#0057d9] rounded-xl py-1.5 z-50 shadow-xl">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.id}`}
                    onClick={() => setCatsOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-[#d5dfeb] hover:bg-[#0a7cff]/20 hover:text-white transition-colors duration-150"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/about"
            className={`py-1.5 border-b-2 transition-colors duration-150 ${
              isNavActive("/about")
                ? "text-white border-[#0a7cff]"
                : "text-[#d5dfeb] border-transparent hover:text-white hover:border-[#0a7cff]/45"
            }`}
          >
            Nosotros
          </Link>

          {isAuthenticated && isAdmin && (
            <Link
              to="/admin-profile"
              className="h-8 px-3 rounded-lg bg-[#131e2c] border border-[#2a384a] hover:border-[#0a7cff] text-xs font-medium text-[#f2f6fb] inline-flex items-center gap-1.5 transition-colors duration-150"
            >
              <IconDashboard size={14} className="text-[#5fb0ff]" />
              Panel Admin
            </Link>
          )}
        </nav>

        {/* Utilidades derecha */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/products"
            className="w-10 h-10 rounded-full hover:bg-white/10 text-[#f2f6fb] flex items-center justify-center transition-colors duration-150"
            aria-label="Buscar repuestos"
          >
            <IconSearch size={18} />
          </Link>

          {!isAdmin && (
            <Link
              to="/cart"
              className="relative w-10 h-10 rounded-full hover:bg-white/10 text-[#f2f6fb] flex items-center justify-center transition-colors duration-150"
              aria-label={`Carrito (${totalItems} productos)`}
            >
              <IconShoppingCart size={18} />
              {totalItems > 0 && (
                <span className="absolute top-1 right-1 bg-[#0a7cff] text-white font-mono-num text-[10px] font-semibold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </Link>
          )}

          {/* Campana de notificaciones */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              type="button"
              onClick={() => setNotifDropdownOpen((v) => !v)}
              aria-label="Notificaciones"
              className="relative w-10 h-10 rounded-full hover:bg-white/10 text-[#f2f6fb] flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <IconBell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#4cc38a] ring-2 ring-[#04090f]" />
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#0e1621] rounded-xl shadow-2xl border border-[#2a384a] overflow-hidden z-50 text-[#f2f6fb]">
                <div className="px-4 py-3 border-b border-white/[0.08] bg-[#131e2c] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#f2f6fb]">
                      Notificaciones
                    </p>
                    <p className="font-mono-num text-[11px] text-[#7d8da1]">
                      Actividad de tienda
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead(isAdmin)}
                      className="text-xs font-medium text-[#5fb0ff] hover:underline cursor-pointer"
                    >
                      Marcar leídas
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#7d8da1]">
                      No hay notificaciones recientes
                    </div>
                  ) : (
                    notifications.slice(0, 12).map((n) => {
                      const isUnread = !readIds.has(n.id);
                      const title = isAdmin ? n.titleAdmin : n.titleClient;
                      const message = isAdmin ? n.messageAdmin : n.messageClient;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors duration-150 cursor-pointer ${
                            isUnread
                              ? "bg-[#131e2c] hover:bg-[#182538]"
                              : "bg-[#0e1621] hover:bg-[#131e2c]"
                          }`}
                        >
                          <div className="mt-0.5 h-8 w-8 rounded-lg bg-[#0a121d] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center shrink-0">
                            {n.type === "NEW_SALE" ? (
                              <IconReceipt size={15} />
                            ) : n.type === "NEW_REVIEW" ? (
                              <IconStar size={15} />
                            ) : (
                              <IconPackage size={15} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-[#f2f6fb] truncate">
                                {title}
                              </p>
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-[#0a7cff] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-[#a9b8ca] mt-0.5 line-clamp-2">
                              {message}
                            </p>
                            <span className="font-mono-num text-[11px] text-[#7d8da1] mt-1 block">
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

          {/* Usuario */}
          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen((v) => !v)}
              aria-label={isAuthenticated ? "Menú de cuenta" : "Iniciar sesión"}
              className="w-10 h-10 rounded-full hover:bg-white/10 text-[#f2f6fb] flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <IconUser size={18} />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-[#0e1621] rounded-xl shadow-2xl border border-[#2a384a] py-1.5 z-50 text-[#f2f6fb]">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={isAdmin ? "/admin-profile" : "/user-profile"}
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#d5dfeb] hover:bg-[#131e2c] hover:text-white"
                    >
                      <IconUser size={15} />
                      {isAdmin ? "Panel Administrador" : "Mi cuenta"}
                    </Link>
                    {!isAdmin && (
                      <Link
                        to="/my-orders"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#d5dfeb] hover:bg-[#131e2c] hover:text-white"
                      >
                        <IconReceipt size={15} />
                        Mis pedidos
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/clasificador-ml"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#d5dfeb] hover:bg-[#131e2c] hover:text-white"
                      >
                        <IconMessageSquare size={15} />
                        Clasificador WhatsApp
                      </Link>
                    )}
                    <div className="my-1 border-t border-white/[0.08]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#ff8a8a] hover:bg-[#e5484d]/10 cursor-pointer"
                    >
                      <IconLogOut size={15} />
                      Cerrar sesión
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-semibold text-[#5fb0ff] hover:bg-[#131e2c]"
                    >
                      Iniciar sesión
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-[#d5dfeb] hover:bg-[#131e2c]"
                    >
                      Crear cuenta nueva
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Botón móvil */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden w-10 h-10 rounded-full hover:bg-white/10 text-[#f2f6fb] flex items-center justify-center cursor-pointer"
            aria-label="Menú"
          >
            {menuOpen ? <IconX size={19} /> : <IconMenu size={19} />}
          </button>
        </div>
      </div>

      {/* Menú móvil */}
      {menuOpen && (
        <div className="lg:hidden bg-[#09101a] border-t border-white/10 px-4 py-3 space-y-1 text-sm">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-[#d5dfeb] hover:text-white"
          >
            Inicio
          </Link>
          <Link
            to="/products"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-[#d5dfeb] hover:text-white"
          >
            Productos
          </Link>
          <Link
            to="/about"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-[#d5dfeb] hover:text-white"
          >
            Nosotros
          </Link>
          {isAuthenticated && isAdmin && (
            <>
              <Link
                to="/admin-profile"
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-[#5fb0ff] font-medium"
              >
                Dashboard BI
              </Link>
              <Link
                to="/clasificador-ml"
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-[#5fb0ff] font-medium"
              >
                Clasificador WhatsApp
              </Link>
            </>
          )}
        </div>
      )}

      {/* Toast flotante en vivo */}
      {liveToast && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm bg-[#0e1621] border border-[#2a384a] rounded-xl shadow-2xl p-4 text-[#f2f6fb] flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#0a121d] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center shrink-0">
            <IconBell size={15} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#f2f6fb]">
              {isAdmin ? liveToast.titleAdmin : liveToast.titleClient}
            </p>
            <p className="text-xs text-[#a9b8ca] mt-0.5 line-clamp-2">
              {isAdmin ? liveToast.messageAdmin : liveToast.messageClient}
            </p>
            <button
              type="button"
              onClick={() => handleNotificationClick(liveToast)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#5fb0ff] hover:underline cursor-pointer"
            >
              Abrir enlace
              <IconArrowRight size={12} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            className="text-[#7d8da1] hover:text-[#f2f6fb] cursor-pointer"
            aria-label="Cerrar alerta"
          >
            <IconX size={14} />
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
