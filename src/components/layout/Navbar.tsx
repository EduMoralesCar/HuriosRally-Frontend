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
  IconLock,
  IconLogOut,
  IconMenu,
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
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("huriosRally_cart");
    setUserDropdownOpen(false);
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
    <header className="w-full bg-white border-b border-slate-200/80 text-slate-900 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Marca */}
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <img
            src="/assets/imgs/logo.webp"
            alt="Hurios Rally"
            className="h-9 w-auto"
          />
          <span className="text-base font-semibold text-slate-900 hidden sm:inline">
            Hurios Rally
          </span>
        </Link>

        {/* Navegación Desktop */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <Link
            to="/"
            className={`transition-colors duration-150 ${
              isNavActive("/")
                ? "text-[#1E4068]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Inicio
          </Link>
          <Link
            to="/products"
            className={`transition-colors duration-150 ${
              isNavActive("/products")
                ? "text-[#1E4068]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Catálogo
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setCatsOpen(true)}
            onMouseLeave={() => setCatsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCatsOpen((v) => !v)}
              className="flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors duration-150 cursor-pointer h-9"
              aria-expanded={catsOpen}
            >
              <span>Categorías</span>
              <IconChevronDown size={14} className="text-slate-400" />
            </button>

            <ul
              className={`absolute top-full left-0 mt-1 w-52 bg-white text-slate-800 rounded-xl border border-slate-200/80 shadow-lg py-1.5 transition-[transform,opacity] duration-150 ${
                catsOpen
                  ? "opacity-100 translate-y-0 visible"
                  : "opacity-0 -translate-y-1 invisible pointer-events-none"
              }`}
              style={{ zIndex: 60 }}
            >
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.id}`}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-[#F6F7F9] hover:text-slate-900 transition-colors duration-150"
                    onClick={() => setCatsOpen(false)}
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <Link
            to="/about"
            className={`transition-colors duration-150 ${
              isNavActive("/about")
                ? "text-[#1E4068]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Nosotros
          </Link>

          {isAuthenticated && isAdmin && (
            <Link
              to="/admin-profile"
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-[#F6F7F9] hover:bg-[#EEF1F5] text-slate-900 text-sm font-medium transition-colors duration-150"
            >
              <span className="w-2 h-2 rounded-full bg-[#1E4068]" />
              Panel admin
            </Link>
          )}
        </nav>

        {/* Acciones Derechas */}
        <div className="flex items-center gap-2">
          {!isAdmin && (
            <Link
              to="/cart"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F6F7F9] text-slate-700 hover:text-slate-900 transition-colors duration-150"
              aria-label={`Carrito de compras (${totalItems} productos)`}
            >
              <IconShoppingCart size={18} />
              {totalItems > 0 && (
                <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </Link>
          )}

          {/* Campana de Notificaciones */}
          <div className="relative" ref={notifDropdownRef}>
            <button
              type="button"
              onClick={() => {
                setNotifDropdownOpen((v) => !v);
                setUserDropdownOpen(false);
              }}
              aria-label="Notificaciones"
              title="Notificaciones en tiempo real"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F6F7F9] text-slate-700 hover:text-slate-900 transition-colors duration-150 cursor-pointer"
            >
              <IconBell size={18} />
              {unreadCount > 0 && (
                <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-slate-200/80 overflow-hidden z-50 text-slate-900">
                <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between bg-[#F6F7F9]">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {isAdmin ? "Alertas de gestión" : "Notificaciones"}
                    </h3>
                    <p className="font-mono-num text-xs text-slate-500">
                      Actualización en vivo
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllNotificationsAsRead(isAdmin)}
                      className="text-xs font-medium text-[#1E4068] hover:underline cursor-pointer"
                    >
                      Marcar leídas
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Sin notificaciones pendientes
                    </div>
                  ) : (
                    notifications.slice(0, 15).map((notif) => {
                      const isUnread = !readIds.has(notif.id);
                      const title = isAdmin ? notif.titleAdmin : notif.titleClient;
                      const message = isAdmin
                        ? notif.messageAdmin
                        : notif.messageClient;

                      return (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationClick(notif)}
                          className={`w-full text-left px-4 py-3 transition-colors duration-150 flex items-start gap-3 cursor-pointer ${
                            isUnread
                              ? "bg-[#EDF3FA]/60 hover:bg-[#EDF3FA]"
                              : "bg-white hover:bg-[#F6F7F9]"
                          }`}
                        >
                          <div className="mt-0.5 h-8 w-8 rounded-lg bg-[#EEF1F5] text-slate-600 flex items-center justify-center shrink-0">
                            {notif.type === "NEW_SALE" ? (
                              <IconReceipt size={16} />
                            ) : notif.type === "NEW_REVIEW" ? (
                              <IconStar size={16} />
                            ) : (
                              <IconPackage size={16} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {title}
                              </p>
                              {isUnread && (
                                <span className="w-2 h-2 rounded-full bg-[#1E4068] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                              {message}
                            </p>
                            <span className="font-mono-num text-[11px] text-slate-400 mt-1 block">
                              {notif.createdAt}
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

          {/* Usuario: Enlace quieto si no ha iniciado sesión, menú si está autenticado */}
          {!isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center h-9 px-3 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors duration-150"
              >
                Iniciar sesión
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center h-9 px-3.5 rounded-lg text-sm font-medium bg-[#1E4068] hover:bg-[#163152] text-white transition-colors duration-150 active:scale-[0.98]"
              >
                Comprar
              </Link>
            </div>
          ) : (
            <div className="relative" ref={userDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setUserDropdownOpen(!userDropdownOpen);
                  setNotifDropdownOpen(false);
                }}
                aria-label="Menú de usuario"
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F6F7F9] text-slate-700 hover:text-slate-900 transition-colors duration-150 cursor-pointer"
              >
                <IconUser size={18} />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200/80 py-1.5 z-50">
                  <Link
                    to={isAdmin ? "/admin-profile" : "/user-profile"}
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-[#F6F7F9] hover:text-slate-900 transition-colors duration-150"
                  >
                    <IconUser size={16} className="text-slate-500" />
                    <span>{isAdmin ? "Panel administrador" : "Mi perfil"}</span>
                  </Link>

                  {!isAdmin && (
                    <Link
                      to="/my-orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-[#F6F7F9] hover:text-slate-900 transition-colors duration-150"
                    >
                      <IconReceipt size={16} className="text-slate-500" />
                      <span>Mis pedidos</span>
                    </Link>
                  )}

                  <Link
                    to="/reset-password"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-[#F6F7F9] hover:text-slate-900 transition-colors duration-150"
                  >
                    <IconLock size={16} className="text-slate-500" />
                    <span>Cambiar contraseña</span>
                  </Link>

                  <hr className="my-1.5 border-slate-200/80" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2] transition-colors duration-150 w-full text-left cursor-pointer"
                  >
                    <IconLogOut size={16} />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Menú Móvil */}
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200/80 text-slate-700 hover:bg-[#F6F7F9] cursor-pointer"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Abrir menú"
          >
            {menuOpen ? <IconX size={18} /> : <IconMenu size={18} />}
          </button>
        </div>
      </div>

      {/* Notificación emergente en tiempo real */}
      {liveToast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm w-full bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200/80 p-4 flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#EDF3FA] text-[#1E4068] flex items-center justify-center shrink-0">
            <IconBell size={16} />
          </div>
          <div
            className="flex-1 min-w-0 cursor-pointer"
            onClick={() => handleNotificationClick(liveToast)}
          >
            <p className="text-xs font-semibold text-slate-900 truncate">
              {isAdmin ? liveToast.titleAdmin : liveToast.titleClient}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
              {isAdmin ? liveToast.messageAdmin : liveToast.messageClient}
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4068] mt-1.5">
              Ver detalle
              <IconArrowRight size={12} />
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label="Cerrar aviso"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <IconX size={14} />
          </button>
        </div>
      )}

      {/* Menú Móvil Desplegable */}
      {menuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 py-3 space-y-1">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="flex items-center h-10 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-[#F6F7F9]"
            >
              Inicio
            </Link>
            <Link
              to="/products"
              onClick={() => setMenuOpen(false)}
              className="flex items-center h-10 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-[#F6F7F9]"
            >
              Catálogo
            </Link>
            <details className="px-3 py-2">
              <summary className="text-sm font-medium text-slate-700 cursor-pointer">
                Categorías
              </summary>
              <ul className="pl-3 mt-2 space-y-1">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/category/${c.id}`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center h-8 text-sm text-slate-600 hover:text-slate-900"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
            <Link
              to="/about"
              onClick={() => setMenuOpen(false)}
              className="flex items-center h-10 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-[#F6F7F9]"
            >
              Nosotros
            </Link>
            <Link
              to={
                !isAuthenticated
                  ? "/login"
                  : isAdmin
                    ? "/admin-profile"
                    : "/user-profile"
              }
              onClick={() => setMenuOpen(false)}
              className="flex items-center h-10 px-3 rounded-lg text-sm font-medium text-[#1E4068] bg-[#EDF3FA]"
            >
              {!isAuthenticated
                ? "Iniciar sesión"
                : isAdmin
                  ? "Panel administrador"
                  : "Mi perfil y pedidos"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
