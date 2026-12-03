import React from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import {
  IconDashboard,
  IconMessageSquare,
  IconPackage,
  IconReceipt,
  IconUser,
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
  const location = useLocation();
  const currentTab = new URLSearchParams(location.search).get("tab");

  const isActiveRoute = (path: string, tab?: string | null) => {
    if (path === "/admin-profile") {
      if (tab === "profile") {
        return location.pathname === "/admin-profile" && currentTab === "profile";
      }
      return location.pathname === "/admin-profile" && currentTab !== "profile";
    }
    return location.pathname === path;
  };

  const modules = [
    {
      label: "Resumen comercial",
      to: "/admin-profile",
      active: isActiveRoute("/admin-profile", null),
      icon: <IconDashboard size={15} />,
    },
    {
      label: "Clasificador WhatsApp",
      to: "/clasificador-ml",
      active: isActiveRoute("/clasificador-ml"),
      icon: <IconMessageSquare size={15} />,
    },
    {
      label: "Inventario",
      to: "/inventario",
      active: isActiveRoute("/inventario"),
      icon: <IconPackage size={15} />,
    },
    {
      label: "Comprobantes",
      to: "/boletas-facturas",
      active: isActiveRoute("/boletas-facturas"),
      icon: <IconReceipt size={15} />,
    },
    {
      label: "Reportes y cuenta",
      to: "/admin-profile?tab=profile",
      active: isActiveRoute("/admin-profile", "profile"),
      icon: <IconUser size={15} />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12] text-[#f2f6fb]">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar fijo en escritorio */}
          <aside className="hidden lg:block w-60 shrink-0 sticky top-24">
            <div className="bg-[#090e17] border border-white/[0.08] rounded-xl p-3 space-y-1">
              <p className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d8da1]">
                Administración
              </p>
              <nav aria-label="Módulos de administración" className="space-y-1">
                {modules.map((mod) => (
                  <Link
                    key={mod.to}
                    to={mod.to}
                    className={`h-10 px-3 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors duration-150 ${
                      mod.active
                        ? "bg-[#0a7cff]/15 text-[#f2f6fb] border border-[#0a7cff]/40"
                        : "text-[#a9b8ca] hover:bg-white/[0.04] hover:text-[#f2f6fb] border border-transparent"
                    }`}
                  >
                    <span className={mod.active ? "text-[#5fb0ff]" : "text-[#7d8da1]"}>
                      {mod.icon}
                    </span>
                    <span className="truncate">{mod.label}</span>
                  </Link>
                ))}
              </nav>
            </div>
          </aside>

          {/* Contenido principal */}
          <main className="flex-1 min-w-0 w-full space-y-6">
            {/* Navegación móvil compacta */}
            <nav
              className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1"
              aria-label="Módulos de administración móvil"
            >
              {modules.map((mod) => (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors duration-150 ${
                    mod.active
                      ? "bg-[#0a7cff] text-white border-[#0a7cff]"
                      : "bg-[#0e1621] text-[#a9b8ca] border-[#2a384a] hover:text-[#f2f6fb]"
                  }`}
                >
                  {mod.icon}
                  <span>{mod.label}</span>
                </Link>
              ))}
            </nav>

            {/* Encabezado limpio */}
            <header className="bg-[#0e1621] border border-white/[0.08] rounded-xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#f2f6fb] truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#a9b8ca] mt-1">
                    {subtitle}
                  </p>
                )}
              </div>

              {headerActions && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {headerActions}
                </div>
              )}
            </header>

            {children}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AdminLayout;
