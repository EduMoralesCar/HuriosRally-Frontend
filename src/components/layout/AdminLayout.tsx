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
      label: "Dashboard BI",
      to: "/admin-profile",
      active: isActiveRoute("/admin-profile", null),
      icon: <IconDashboard size={15} />,
    },
    {
      label: "Clasificador ML",
      to: "/clasificador-ml",
      active: isActiveRoute("/clasificador-ml"),
      icon: <IconMessageSquare size={15} />,
    },
    {
      label: "Inventario y stock",
      to: "/inventario",
      active: isActiveRoute("/inventario"),
      icon: <IconPackage size={15} />,
    },
    {
      label: "Boletas y facturas",
      to: "/boletas-facturas",
      active: isActiveRoute("/boletas-facturas"),
      icon: <IconReceipt size={15} />,
    },
    {
      label: "Reportes y perfil",
      to: "/admin-profile?tab=profile",
      active: isActiveRoute("/admin-profile", "profile"),
      icon: <IconUser size={15} />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF] text-[#0C1424]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Encabezado corporativo estilo FullStack */}
        <section className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="h-11 w-11 rounded-lg bg-[#27557a] text-white flex items-center justify-center shrink-0">
                <IconDashboard size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-semibold text-[#27557a] truncate">
                    {title}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EBF3FA] text-[#27557a] text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                    Sincronización activa
                  </span>
                </div>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {headerActions && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {headerActions}
              </div>
            )}
          </div>

          {/* Módulos de navegación corporativos */}
          <nav
            className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
            aria-label="Módulos de administración"
          >
            {modules.map((mod) => (
              <Link
                key={mod.to}
                to={mod.to}
                className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 ${
                  mod.active
                    ? "bg-[#27557a] text-white border-[#27557a]"
                    : "bg-[#F3F9FF] hover:bg-[#E3E8F6] text-[#27557a] border-[#B2C0E6]/70"
                }`}
              >
                {mod.icon}
                <span className="truncate">{mod.label}</span>
              </Link>
            ))}
          </nav>
        </section>

        {children}
      </main>

      <Footer />
    </div>
  );
};

export default AdminLayout;
