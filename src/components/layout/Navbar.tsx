import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { getToken, clearToken, getRole } from "../../utils/token";
import {
  getStoredNotifications,
  getReadNotificationIds,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  syncFromBackendFeed,
  type AppNotification,
} from "../../api/realtimeSync";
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

  const isAuthenticated = !!getToken();
  const isAdmin = getRole() === "ADMINISTRADOR";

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
      void syncFromBackendFeed();
    }, 4000);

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
    <header className="w-full bg-[#3B5180] text-white sticky top-0 z-50 border-b border-[#223150]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/assets/imgs/logo.webp"
            alt="Hurios Rally"
            className="h-11 w-auto rounded bg-white/95 p-0.5"
          />
          <span className="text-base font-semibold tracking-tight text-white hidden sm:inline">
            Hurios Rally
          </span>
        </Link>

        {/* Navegación Desktop */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <Link
            to="/"
            className={`transition-colors duration-150 ${
              isNavActive("/")
                ? "text-white underline underline-offset-4"
                : "text-white/85 hover:text-white"
            }`}
          >
            Inicio
          </Link>

          <Link
            to="/products"
            className={`transition-colors duration-150 ${
              isNavActive("/products")
                ? "text-white underline underline-offset-4"
                : "text-white/85 hover:text-white"
            }`}
          >
            Productos
          </Link>

          {/* Dropdown Categorías */}
          <div className="relative" ref={catsDropdownRef}>
            <button
              type="button"
              onClick={() => setCatsOpen((v) => !v)}
              aria-expanded={catsOpen}
              className="flex items-center gap-1 text-white/85 hover:text-white transition-colors duration-150 cursor-pointer"
            >
              Categorías
              <IconChevronDown size={15} />
            </button>

            {catsOpen && (
              <div className="absolute top-full left-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 text-[#0C1424]">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.id}`}
                    onClick={() => setCatsOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#EBF3FA] hover:text-[#27557a] transition-colors duration-150"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/about"
            className={`transition-colors duration-150 ${
              isNavActive("/about")
                ? "text-white underline underline-offset-4"
                : "text-white/85 hover:text-white"
            }`}
          >
            Nosotros
          </Link>

          {isAdmin && (
            <div className="flex items-center gap-2 ml-2">
              <Link
                to="/admin-profile"
                className="h-8 px-3 rounded-lg bg-white text-[#27557a] font-semibold text-xs hover:bg-[#F3F9FF] inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <IconDashboard size={14} />
                Dashboard Admin
              </Link>
              <Link
                to="/clasificador-ml"
                className="h-8 px-3 rounded-lg bg-[#223150] text-white font-medium text-xs hover:bg-[#1e4361] inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <IconMessageSquare size={14} />
                Clasificador ML
              </Link>
            </div>
          )}
        </nav>

        {/* Acciones derecha */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isAdmin && (
            <Link
              to="/cart"
              className="relative h-9 w-9 rounded-lg hover:bg-white/10 text-white flex items-center justify-center transition-colors duration-150"
              aria-label={`Carrito (${totalItems} productos)`}
            >
              <IconShoppingCart size={20} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#DC2626] text-white font-mono-num text-[10px] font-semibold rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </Link>
          )}

          {/* Campana notificaciones */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              type="button"
              onClick={() => setNotifDropdownOpen((v) => !v)}
              aria-label="Notificaciones"
              className="relative h-9 w-9 rounded-lg hover:bg-white/10 text-white flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <IconBell size={19} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-white text-[#27557a] font-mono-num text-[10px] font-semibold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 text-[#0C1424]">
                <div className="px-4 py-3 border-b border-slate-200 bg-[#F3F9FF] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#27557a]">
                      Notificaciones en vivo
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-500">
                      Actualizaciones de tienda
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead(isAdmin)}
                      className="text-xs font-medium text-[#27557a] hover:underline cursor-pointer"
                    >
                      Marcar leídas
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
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
                              ? "bg-[#EBF3FA]/70 hover:bg-[#EBF3FA]"
                              : "bg-white hover:bg-[#F3F9FF]"
                          }`}
                        >
                          <div className="mt-0.5 h-8 w-8 rounded-lg bg-[#E3E8F6] text-[#27557a] flex items-center justify-center shrink-0">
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
                              <p className="text-xs font-semibold text-[#0C1424] truncate">
                                {title}
                              </p>
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-[#27557a] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                              {message}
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

          {/* Botón circular blanco de usuario */}
          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen((v) => !v)}
              aria-label={isAuthenticated ? "Menú de cuenta" : "Iniciar sesión"}
              className="h-9 w-9 rounded-full bg-white text-[#27557a] hover:bg-[#E3E8F6] flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <IconUser size={18} />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-[#0C1424]">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={isAdmin ? "/admin-profile" : "/user-profile"}
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#EBF3FA] hover:text-[#27557a]"
                    >
                      <IconUser size={15} />
                      {isAdmin ? "Panel Administrador" : "Mi perfil"}
                    </Link>
                    {!isAdmin && (
                      <Link
                        to="/my-orders"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#EBF3FA] hover:text-[#27557a]"
                      >
                        <IconReceipt size={15} />
                        Mis pedidos
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/clasificador-ml"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#EBF3FA] hover:text-[#27557a]"
                      >
                        <IconMessageSquare size={15} />
                        Clasificador ML
                      </Link>
                    )}
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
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
                      className="block px-4 py-2 text-xs font-semibold text-[#27557a] hover:bg-[#EBF3FA]"
                    >
                      Iniciar sesión
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-[#F3F9FF]"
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
            className="lg:hidden h-9 w-9 rounded-lg hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
            aria-label="Menú"
          >
            {menuOpen ? <IconX size={20} /> : <IconMenu size={20} />}
          </button>
        </div>
      </div>

      {/* Menú móvil */}
      {menuOpen && (
        <div className="lg:hidden bg-[#223150] border-t border-white/10 px-4 py-4 space-y-2 text-sm">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-white/90 hover:text-white"
          >
            Inicio
          </Link>
          <Link
            to="/products"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-white/90 hover:text-white"
          >
            Productos
          </Link>
          <Link
            to="/about"
            onClick={() => setMenuOpen(false)}
            className="block py-2 text-white/90 hover:text-white"
          >
            Nosotros
          </Link>
          {isAdmin && (
            <>
              <Link
                to="/admin-profile"
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-white font-medium"
              >
                Dashboard Admin
              </Link>
              <Link
                to="/clasificador-ml"
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-white font-medium"
              >
                Clasificador ML
              </Link>
            </>
          )}
        </div>
      )}

      {/* Toast flotante en vivo */}
      {liveToast && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm bg-white border border-slate-200 rounded-xl shadow-lg p-4 text-[#0C1424] flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#EBF3FA] text-[#27557a] flex items-center justify-center shrink-0">
            <IconBell size={15} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#0C1424]">
              {isAdmin ? liveToast.titleAdmin : liveToast.titleClient}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
              {isAdmin ? liveToast.messageAdmin : liveToast.messageClient}
            </p>
            <button
              type="button"
              onClick={() => handleNotificationClick(liveToast)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#27557a] hover:underline cursor-pointer"
            >
              Abrir enlace
              <IconArrowRight size={12} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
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
