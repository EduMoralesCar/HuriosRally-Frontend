import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import { ProfileAvatar } from "../components/user/ProfileAvatar";
import { getAllProducts, type Product } from "../api/products";
import { getAllSales, type PaymentSale } from "../api/payments";
import { downloadExportReport, type ExportType } from "../api/exports";
import {
  getUserProfile,
  updateUserProfile,
  type UserProfile,
} from "../api/user";
import {
  getLocalSalesMirror,
  getLocalStockDeltas,
  getStoredReviews,
  pushRealtimeNotification,
  syncFromBackendFeed,
  type LocalSaleMirrorEvent,
  type ProductReview,
} from "../api/realtimeSync";
import { getToken } from "../utils/token";
import { useAdminSessionTimeout } from "../hooks/useAdminSessionTimeout";
import {
  IconArrowRight,
  IconCheck,
  IconDownload,
  IconRefresh,
  IconSend,
  IconSliders,
  IconStar,
  IconX,
} from "../components/ui/Icons";

type PeriodFilter = "today" | "7d" | "30d" | "all";
type PaymentFilter = "all" | "card" | "yape";
type StockFilter = "all" | "critical" | "normal" | "out";

function normalizePaymentMethod(method?: string): "card" | "yape" {
  const m = (method || "").toLowerCase();
  if (m.includes("yape")) return "yape";
  return "card";
}

function formatCurrency(val: number) {
  return `S/ ${Number(val || 0).toFixed(2)}`;
}

export function AdminProfile() {
  useAdminSessionTimeout();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") === "profile" ? "profile" : "dashboard";

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<PaymentSale[]>([]);
  const [mirrorSales, setMirrorSales] = useState<LocalSaleMirrorEvent[]>([]);
  const [stockDeltas, setStockDeltas] = useState<Record<number, number>>({});
  const [reviews, setReviews] = useState<ProductReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Segmentadores BI
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  // Difusión de promociones
  const [promoProductId, setPromoProductId] = useState<string>("");
  const [promoMessage, setPromoMessage] = useState<string>("");
  const [promoStatus, setPromoStatus] = useState<string | null>(null);
  const [sendingPromo, setSendingPromo] = useState(false);

  // Reportes Excel & edición de perfil
  const [exportingType, setExportingType] = useState<ExportType | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const loadDashboardData = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const [prof, prods, backendSales] = await Promise.all([
        getUserProfile(),
        getAllProducts(),
        getAllSales().catch(() => [] as PaymentSale[]),
      ]);

      setProfile(prof);
      setFullName(prof.fullName || "");
      setPhone(prof.phone || "");
      setAddress(prof.address || "");

      setProducts(prods);
      setSales(backendSales);
      setMirrorSales(getLocalSalesMirror());
      setStockDeltas(getLocalStockDeltas());
      setReviews(getStoredReviews());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar métricas administrativas",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!getToken()) {
      navigate("/login");
      return;
    }

    void syncFromBackendFeed();
    void loadDashboardData(false);

    const handleRealtimeEvent = () => {
      setMirrorSales(getLocalSalesMirror());
      setStockDeltas(getLocalStockDeltas());
      setReviews(getStoredReviews());
    };

    window.addEventListener("hurios-realtime-updated", handleRealtimeEvent);
    return () => {
      window.removeEventListener("hurios-realtime-updated", handleRealtimeEvent);
    };
  }, [navigate, loadDashboardData]);

  // Combinar ventas backend + espejo local en vivo
  const combinedSales: PaymentSale[] = useMemo(() => {
    const existingIds = new Set(sales.map((s) => s.id));
    const extraMirror: PaymentSale[] = mirrorSales
      .filter((m) => !existingIds.has(Number(m.orderId || m.id)))
      .map((m) => ({
        id: Number(m.orderId || m.id),
        fullName: m.fullName || m.customerName || "Cliente Web",
        phone: "---",
        documentType: "dni",
        deliveryMethod: "delivery",
        paymentMethod: m.paymentMethod || "Tarjeta",
        subtotal: Number(m.total || 0),
        shippingCost: 0,
        total: Number(m.total || 0),
        status: "PAGADO",
        createdAt: m.createdAt || new Date().toISOString(),
        updatedAt: m.createdAt || new Date().toISOString(),
        items: (m.items || []).map((it, idx) => ({
          id: idx + 1,
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice || 0),
          subtotal: Number(it.unitPrice || 0) * Number(it.quantity || 1),
          product: {
            id: Number(it.productId),
            name: it.productName,
          },
        })),
      }));

    return [...extraMirror, ...sales];
  }, [sales, mirrorSales]);

  // Productos con stock ajustado por overrides locales en tiempo real
  const adjustedProducts = useMemo(() => {
    return products.map((p) => ({
      ...p,
      stock:
        stockDeltas[p.id] !== undefined ? stockDeltas[p.id] : Number(p.stock ?? 0),
    }));
  }, [products, stockDeltas]);

  const productById = useMemo(() => {
    const map = new Map<number, Product>();
    for (const p of adjustedProducts) {
      map.set(p.id, p);
    }
    return map;
  }, [adjustedProducts]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of adjustedProducts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [adjustedProducts]);

  const filteredSales = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const ms7d = now - 7 * 24 * 60 * 60 * 1000;
    const ms30d = now - 30 * 24 * 60 * 60 * 1000;

    return combinedSales.filter((sale) => {
      if (periodFilter !== "all" && sale.createdAt) {
        const ts = new Date(sale.createdAt).getTime();
        if (periodFilter === "today" && ts < startOfToday.getTime()) return false;
        if (periodFilter === "7d" && ts < ms7d) return false;
        if (periodFilter === "30d" && ts < ms30d) return false;
      }

      if (paymentFilter !== "all") {
        if (normalizePaymentMethod(sale.paymentMethod) !== paymentFilter) {
          return false;
        }
      }

      if (categoryFilter !== "all") {
        const matchesCat = (sale.items || []).some((it) => {
          const pid = it.product?.id;
          const prod = pid ? productById.get(pid) : undefined;
          return (prod?.category || "").toLowerCase() === categoryFilter.toLowerCase();
        });
        if (!matchesCat) return false;
      }

      return true;
    });
  }, [combinedSales, periodFilter, paymentFilter, categoryFilter, productById]);

  const filteredProducts = useMemo(() => {
    return adjustedProducts.filter((p) => {
      if (
        categoryFilter !== "all" &&
        (p.category || "").toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      const stock = p.stock ?? 0;
      if (stockFilter === "critical" && (stock <= 0 || stock > 5)) return false;
      if (stockFilter === "normal" && stock <= 5) return false;
      if (stockFilter === "out" && stock > 0) return false;
      return true;
    });
  }, [adjustedProducts, categoryFilter, stockFilter]);

  // KPIs
  const totalRevenue = useMemo(
    () => filteredSales.reduce((acc, s) => acc + (Number(s.total) || 0), 0),
    [filteredSales],
  );
  const totalOrders = filteredSales.length;
  const averageTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const inventoryValuation = useMemo(
    () =>
      filteredProducts.reduce(
        (acc, p) => acc + (Number(p.price) || 0) * Math.max(0, Number(p.stock) || 0),
        0,
      ),
    [filteredProducts],
  );

  const criticalCount = useMemo(
    () => filteredProducts.filter((p) => (p.stock ?? 0) <= 5).length,
    [filteredProducts],
  );

  const avgReviewScore = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    return sum / reviews.length;
  }, [reviews]);

  // Evolución diaria de ingresos (últimos 7 días activos)
  const revenueSeries = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; orders: number }>();
    const sorted = [...filteredSales].sort(
      (a, b) =>
        new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
    );

    for (const s of sorted) {
      const dateObj = s.createdAt ? new Date(s.createdAt) : new Date();
      const isoDay = dateObj.toISOString().slice(0, 10);
      const label = dateObj.toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "short",
      });
      const prev = map.get(isoDay) || { label, revenue: 0, orders: 0 };
      prev.revenue += Number(s.total) || 0;
      prev.orders += 1;
      map.set(isoDay, prev);
    }

    const list = Array.from(map.values()).slice(-7);
    const maxRev = Math.max(...list.map((d) => d.revenue), 1);
    return { list, maxRev };
  }, [filteredSales]);

  // Medios de pago (Tarjeta vs Yape)
  const paymentDistribution = useMemo(() => {
    const totals = {
      card: { count: 0, amount: 0 },
      yape: { count: 0, amount: 0 },
    };
    for (const s of filteredSales) {
      const key = normalizePaymentMethod(s.paymentMethod);
      totals[key].count += 1;
      totals[key].amount += Number(s.total) || 0;
    }
    const grandTotal = Math.max(totals.card.amount + totals.yape.amount, 1);

    return [
      {
        key: "card" as const,
        label: "Tarjeta crédito/débito",
        color: "#1E4068",
        count: totals.card.count,
        amount: totals.card.amount,
        pct: Math.round((totals.card.amount / grandTotal) * 100),
      },
      {
        key: "yape" as const,
        label: "Transferencia Yape",
        color: "#6D8CB3",
        count: totals.yape.count,
        amount: totals.yape.amount,
        pct: Math.round((totals.yape.amount / grandTotal) * 100),
      },
    ];
  }, [filteredSales]);

  // Ingresos vs Stock por categoría
  const categoryAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        category: string;
        revenue: number;
        unitsSold: number;
        stockValue: number;
        stockUnits: number;
      }
    >();

    for (const p of adjustedProducts) {
      const cat = p.category || "General";
      const entry = map.get(cat) || {
        category: cat,
        revenue: 0,
        unitsSold: 0,
        stockValue: 0,
        stockUnits: 0,
      };
      const st = Math.max(0, Number(p.stock) || 0);
      entry.stockUnits += st;
      entry.stockValue += st * (Number(p.price) || 0);
      map.set(cat, entry);
    }

    for (const s of filteredSales) {
      for (const it of s.items || []) {
        const pid = it.product?.id;
        const prod = pid ? productById.get(pid) : undefined;
        const cat = prod?.category || "General";
        const entry = map.get(cat) || {
          category: cat,
          revenue: 0,
          unitsSold: 0,
          stockValue: 0,
          stockUnits: 0,
        };
        entry.revenue +=
          Number(it.subtotal) || Number(it.unitPrice) * Number(it.quantity) || 0;
        entry.unitsSold += Number(it.quantity) || 0;
        map.set(cat, entry);
      }
    }

    const rows = Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue || b.stockValue - a.stockValue)
      .slice(0, 7);
    const maxVal = Math.max(...rows.map((r) => Math.max(r.revenue, r.stockValue)), 1);
    return { rows, maxVal };
  }, [adjustedProducts, filteredSales, productById]);

  // Top rotación y candidatos a promoción
  const { topSellers, promotionCandidates } = useMemo(() => {
    const soldMap = new Map<number, { units: number; revenue: number }>();
    for (const s of filteredSales) {
      for (const it of s.items || []) {
        const pid = it.product?.id;
        if (!pid) continue;
        const prev = soldMap.get(pid) || { units: 0, revenue: 0 };
        prev.units += Number(it.quantity) || 0;
        prev.revenue +=
          Number(it.subtotal) || Number(it.unitPrice) * Number(it.quantity) || 0;
        soldMap.set(pid, prev);
      }
    }

    const enriched = filteredProducts.map((p) => {
      const stats = soldMap.get(p.id) || { units: 0, revenue: 0 };
      const st = Number(p.stock ?? 0);
      return {
        ...p,
        unitsSold: stats.units,
        revenue: stats.revenue,
        stock: st,
      };
    });

    return {
      topSellers: [...enriched]
        .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
        .slice(0, 5),
      promotionCandidates: [...enriched]
        .filter((p) => p.stock >= 5)
        .sort((a, b) => a.unitsSold - b.unitsSold || b.stock - a.stock)
        .slice(0, 5),
    };
  }, [filteredProducts, filteredSales]);

  const handleSelectCandidateForPromo = (prod: Product) => {
    setPromoProductId(String(prod.id));
    const discounted = (Number(prod.price) * 0.85).toFixed(2);
    setPromoMessage(
      `Oferta en ${prod.name}: 15% de descuento por stock en tienda (S/ ${discounted}).`,
    );
    document
      .getElementById("panel-promociones-admin")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSendPromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoMessage.trim()) return;

    setSendingPromo(true);
    setPromoStatus(null);
    const selectedProd = adjustedProducts.find(
      (p) => String(p.id) === promoProductId,
    );

    try {
      await pushRealtimeNotification({
        type: "PROMOTION",
        targetRole: "ALL",
        productId: selectedProd?.id,
        titleAdmin: selectedProd
          ? `Promoción publicada: ${selectedProd.name}`
          : "Campaña promocional publicada",
        messageAdmin: promoMessage.trim(),
        linkAdmin: "/admin-profile",
        titleClient: selectedProd
          ? `Oferta disponible en ${selectedProd.name}`
          : "Nueva promoción en Hurios Rally",
        messageClient: promoMessage.trim(),
        linkClient: selectedProd
          ? `/products?productId=${selectedProd.id}`
          : "/products",
      });

      setPromoStatus("Promoción difundida en tiempo real a los clientes");
      setPromoMessage("");
      setPromoProductId("");
      setTimeout(() => setPromoStatus(null), 4000);
    } catch {
      setPromoStatus("No se pudo publicar la promoción en este momento");
    } finally {
      setSendingPromo(false);
    }
  };

  const handleDownloadReport = async (type: ExportType) => {
    try {
      setExportingType(type);
      setExportStatus(null);
      const fileName = await downloadExportReport(type);
      setExportStatus(`Archivo descargado: ${fileName}`);
      setTimeout(() => setExportStatus(null), 4500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al exportar reporte Excel",
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      setError(null);
      await updateUserProfile({
        fullName,
        phone,
        address,
      });
      setEditingProfile(false);
      setProfileFeedback("Datos de administrador actualizados");
      await loadDashboardData(true);
      setTimeout(() => setProfileFeedback(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar perfil",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const resetFilters = () => {
    setPeriodFilter("all");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setStockFilter("all");
  };

  const hasActiveFilters =
    periodFilter !== "all" ||
    categoryFilter !== "all" ||
    paymentFilter !== "all" ||
    stockFilter !== "all";

  return (
    <AdminLayout
      title={activeTab === "profile" ? "Reportes y perfil" : "Resumen comercial"}
      subtitle={
        activeTab === "profile"
          ? "Exportación de libros Excel SUNAT/operativos y configuración de cuenta"
          : "Indicadores de ventas, rotación de inventario y seguimiento en vivo"
      }
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboardData(true)}
            disabled={refreshing}
            className="h-9 px-3 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F6F7F9] text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <IconRefresh size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
          <div className="hidden sm:inline-flex bg-[#EEF1F5] p-0.5 rounded-lg border border-slate-200/80">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Dashboard BI
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: "profile" })}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                activeTab === "profile"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Reportes y perfil
            </button>
          </div>
        </div>
      }
    >
      {error && (
        <div className="bg-[#FEF2F2] border border-red-200 rounded-xl p-4 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200/80 rounded-xl p-8 text-sm text-slate-500">
          Cargando panel operativo...
        </div>
      ) : activeTab === "dashboard" ? (
        <div className="space-y-6">
          {/* Barra de filtros / Slicers */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 mr-1">
                <IconSliders size={14} />
                Segmentación
              </span>

              <div className="inline-flex rounded-lg border border-slate-200 bg-[#F6F7F9] p-0.5">
                {(
                  [
                    ["today", "Hoy"],
                    ["7d", "7 días"],
                    ["30d", "30 días"],
                    ["all", "Todo"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPeriodFilter(val)}
                    className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      periodFilter === val
                        ? "bg-white text-[#1E4068] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-[#1E4068]"
              >
                <option value="all">Todas las categorías</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-[#1E4068]"
              >
                <option value="all">Todos los pagos</option>
                <option value="card">Tarjeta</option>
                <option value="yape">Yape</option>
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-[#1E4068]"
              >
                <option value="all">Todo el stock</option>
                <option value="normal">Stock saludable (&gt;5)</option>
                <option value="critical">Stock crítico (1-5)</option>
                <option value="out">Agotado (0)</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4068] hover:underline cursor-pointer"
              >
                <IconX size={13} />
                Limpiar filtros
              </button>
            )}
          </section>

          {/* 4 KPIs compactos */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                Ingresos del periodo
              </span>
              <p className="font-mono-num text-2xl font-semibold text-slate-900">
                {formatCurrency(totalRevenue)}
              </p>
              <p className="font-mono-num text-xs text-slate-500">
                Ticket promedio: {formatCurrency(averageTicket)}
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                Pedidos confirmados
              </span>
              <p className="font-mono-num text-2xl font-semibold text-slate-900">
                {totalOrders}
              </p>
              <p className="text-xs text-[#15803D] font-medium">
                Boletas y Facturas emitidas
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                Capital en inventario
              </span>
              <p className="font-mono-num text-2xl font-semibold text-slate-900">
                {formatCurrency(inventoryValuation)}
              </p>
              <p
                className={`font-mono-num text-xs font-medium ${
                  criticalCount > 0 ? "text-[#B45309]" : "text-[#15803D]"
                }`}
              >
                {criticalCount} repuestos en stock crítico (≤ 5)
              </p>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1.5">
              <span className="text-xs font-medium text-slate-500">
                Satisfacción en catálogo
              </span>
              <p className="font-mono-num text-2xl font-semibold text-slate-900">
                {avgReviewScore > 0 ? `${avgReviewScore.toFixed(1)} / 5.0` : "4.8 / 5.0"}
              </p>
              <p className="font-mono-num text-xs text-slate-500">
                {reviews.length} reseñas registradas
              </p>
            </div>
          </section>

          {/* Gráfica Principal + Medios de pago + Acceso ML */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-xl p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Evolución diaria de ingresos
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Últimos días con ventas registradas según segmentación activa
                  </p>
                </div>
                <span className="font-mono-num text-xs font-medium text-[#1E4068] bg-[#EDF3FA] px-2.5 py-1 rounded">
                  {revenueSeries.list.length} días activos
                </span>
              </div>

              {revenueSeries.list.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  No hay ventas para los filtros seleccionados.
                </div>
              ) : (
                <div className="pt-6 space-y-2">
                  <div className="h-52 flex items-end justify-around gap-3 border-b border-slate-200 pb-2 px-2">
                    {revenueSeries.list.map((point) => {
                      const heightPct = Math.max(
                        10,
                        Math.round((point.revenue / revenueSeries.maxRev) * 100),
                      );
                      return (
                        <div
                          key={point.label}
                          className="flex-1 flex flex-col items-center justify-end h-full group"
                        >
                          <span className="font-mono-num text-[11px] font-medium text-slate-700 mb-1.5">
                            S/ {point.revenue.toFixed(0)}
                          </span>
                          <div className="w-full max-w-[48px] bg-[#EEF1F5] rounded-t-md h-36 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-[#1E4068] group-hover:bg-[#163152] transition-[height] duration-300 rounded-t-md"
                              style={{ height: `${heightPct}%` }}
                              title={`${point.label}: ${formatCurrency(point.revenue)} (${point.orders} pedidos)`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-around gap-3 pt-1 px-2">
                    {revenueSeries.list.map((point) => (
                      <div key={point.label} className="flex-1 text-center">
                        <p className="text-xs font-medium text-slate-700">
                          {point.label}
                        </p>
                        <p className="font-mono-num text-[11px] text-slate-400">
                          {point.orders} {point.orders === 1 ? "orden" : "órdenes"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-5">
              {/* Medios de pago */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex-1 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Ingresos por medio de pago
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pulsa un método para filtrar
                  </p>
                </div>

                <div className="w-full h-3 rounded-full bg-[#EEF1F5] overflow-hidden flex">
                  {paymentDistribution.map((slice) => (
                    <div
                      key={slice.key}
                      style={{
                        width: `${slice.pct}%`,
                        backgroundColor: slice.color,
                      }}
                      title={`${slice.label}: ${slice.pct}%`}
                    />
                  ))}
                </div>

                <div className="space-y-2">
                  {paymentDistribution.map((item) => {
                    const selected = paymentFilter === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setPaymentFilter(selected ? "all" : item.key)
                        }
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs transition-colors duration-150 cursor-pointer ${
                          selected
                            ? "border-[#1E4068] bg-[#EDF3FA]"
                            : "border-slate-200/80 bg-white hover:bg-[#F6F7F9]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-medium text-slate-800 truncate">
                            {item.label}
                          </span>
                          <span className="font-mono-num text-slate-400">
                            ({item.count})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num font-semibold text-slate-900">
                            {formatCurrency(item.amount)}
                          </span>
                          <span className="font-mono-num text-slate-500 w-9 text-right">
                            {item.pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Acceso directo al Clasificador ML */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                    Modelo v2.1.0 · Bot WhatsApp
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#15803D]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                    Activo
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  Regresión Logística Multiclase
                </p>
                <p className="font-mono-num text-xs text-slate-600">
                  CV F1 96.57% · Test F1 95.23% · +51 937 395 986
                </p>
                <Link
                  to="/clasificador-ml"
                  className="w-full h-9 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
                >
                  Abrir clasificador ML
                  <IconArrowRight size={14} />
                </Link>
              </div>
            </div>
          </section>

          {/* Categorías: Ingresos vs Capital en Stock */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Desempeño por categoría: ingresos vs. capital en stock
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Haz clic en una fila para filtrar tablas por esa línea de repuestos
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1E4068]" />
                  Ingresos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C7D4E5]" />
                  Capital en stock
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {categoryAnalytics.rows.map((row) => {
                const revWidth = Math.round(
                  (row.revenue / categoryAnalytics.maxVal) * 100,
                );
                const stockWidth = Math.round(
                  (row.stockValue / categoryAnalytics.maxVal) * 100,
                );
                const isSelected =
                  categoryFilter.toLowerCase() === row.category.toLowerCase();

                return (
                  <button
                    key={row.category}
                    type="button"
                    onClick={() =>
                      setCategoryFilter(isSelected ? "all" : row.category)
                    }
                    className={`w-full text-left p-3 rounded-lg border transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? "border-[#1E4068] bg-[#EDF3FA]/60"
                        : "border-slate-100 hover:bg-[#F6F7F9]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-slate-900">
                        {row.category}
                      </span>
                      <span className="font-mono-num text-slate-600">
                        Ventas: {formatCurrency(row.revenue)} ({row.unitsSold} uds.) ·
                        Stock: {formatCurrency(row.stockValue)} ({row.stockUnits} uds.)
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 bg-[#EEF1F5] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1E4068] rounded-full"
                          style={{ width: `${Math.max(2, revWidth)}%` }}
                        />
                      </div>
                      <div className="h-2 bg-[#EEF1F5] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#C7D4E5] rounded-full"
                          style={{ width: `${Math.max(2, stockWidth)}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tablas Top Rotación y Candidatos a Promoción */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Mayor rotación
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Repuestos con mayor salida de unidades
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {topSellers.map((prod) => (
                  <div
                    key={prod.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {prod.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {prod.category || "General"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num font-semibold text-[#1E4068]">
                        {formatCurrency(prod.revenue)}
                      </p>
                      <p className="font-mono-num text-xs text-slate-500">
                        {prod.unitsSold} vendidas
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Candidatos a promoción
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mayor disponibilidad en almacén para impulsar rotación
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {promotionCandidates.map((prod) => (
                  <div
                    key={prod.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {prod.name}
                      </p>
                      <p className="font-mono-num text-xs text-slate-500">
                        Stock {prod.stock} uds. · {formatCurrency(prod.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectCandidateForPromo(prod)}
                      className="h-8 px-3 rounded-lg bg-[#EDF3FA] hover:bg-[#1E4068] text-[#1E4068] hover:text-white text-xs font-medium transition-colors duration-150 shrink-0 cursor-pointer"
                    >
                      Promocionar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Difusión de Promoción + Últimas Valoraciones */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              id="panel-promociones-admin"
              onSubmit={handleSendPromotion}
              className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Difundir promoción en tiempo real
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Envía una alerta directa al catálogo de clientes conectados
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Producto vinculado (opcional)
                </label>
                <select
                  value={promoProductId}
                  onChange={(e) => setPromoProductId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                >
                  <option value="">Campaña general de tienda</option>
                  {adjustedProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatCurrency(p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mensaje promocional
                </label>
                <textarea
                  rows={3}
                  value={promoMessage}
                  onChange={(e) => setPromoMessage(e.target.value)}
                  placeholder="Ej. 15% de descuento en kit de arrastre durante esta semana"
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                />
              </div>

              {promoStatus && (
                <div className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-3 py-2 rounded-lg inline-flex items-center gap-1.5 w-full">
                  <IconCheck size={14} />
                  {promoStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={sendingPromo || !promoMessage.trim()}
                className="h-10 px-5 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <IconSend size={14} />
                {sendingPromo ? "Publicando..." : "Publicar en vivo"}
              </button>
            </form>

            <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Últimas valoraciones de clientes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Opiniones verificadas del catálogo público
                </p>
              </div>
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {reviews.slice(0, 6).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3.5 rounded-lg bg-[#F6F7F9] border border-slate-200/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {rev.productName}
                      </span>
                      <span className="inline-flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <IconStar
                            key={s}
                            size={12}
                            filled={s <= rev.rating}
                            className={
                              s <= rev.rating ? "text-[#D97706]" : "text-slate-300"
                            }
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{rev.comment}</p>
                    <p className="font-mono-num text-[11px] text-slate-500">
                      {rev.userName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Ventas recientes */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Ventas recientes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Últimas transacciones procesadas
                </p>
              </div>
              <Link
                to="/boletas-facturas"
                className="text-xs font-medium text-[#1E4068] hover:underline"
              >
                Ver comprobantes
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 font-medium">Pedido</th>
                    <th className="py-2.5 font-medium">Cliente</th>
                    <th className="py-2.5 font-medium">Comprobante</th>
                    <th className="py-2.5 font-medium">Pago</th>
                    <th className="py-2.5 font-medium">Fecha</th>
                    <th className="py-2.5 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSales.slice(0, 8).map((sale) => (
                    <tr key={sale.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 font-mono-num text-xs font-medium text-[#1E4068]">
                        #{sale.id}
                      </td>
                      <td className="py-3 text-slate-900">{sale.fullName}</td>
                      <td className="py-3 text-xs text-slate-600">
                        {sale.documentType?.toLowerCase() === "dni"
                          ? "Boleta"
                          : "Factura"}
                      </td>
                      <td className="py-3 text-xs text-slate-600">
                        {sale.paymentMethod}
                      </td>
                      <td className="py-3 font-mono-num text-xs text-slate-500">
                        {new Date(sale.createdAt).toLocaleDateString("es-PE")}
                      </td>
                      <td className="py-3 font-mono-num font-semibold text-slate-900 text-right">
                        {formatCurrency(sale.total)}
                      </td>
                    </tr>
                  ))}
                  {filteredSales.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-xs text-slate-500"
                      >
                        No existen ventas registradas con estos filtros.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        /* Tab Reportes y Perfil */
        <div className="space-y-6">
          {/* Exportación Excel */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Exportación de reportes Excel (.xlsx)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Descarga libros estructurados directamente desde la base de datos PostgreSQL
              </p>
            </div>

            {exportStatus && (
              <div className="bg-[#F0FDF4] border border-green-200 text-[#15803D] px-3.5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 w-full">
                <IconCheck size={15} />
                {exportStatus}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  {
                    type: "sales" as ExportType,
                    title: "Reporte de ventas",
                    desc: "Pedidos, métodos de pago, IGV y estados",
                  },
                  {
                    type: "products" as ExportType,
                    title: "Catálogo e inventario",
                    desc: "Stock actual, precios y categorías registradas",
                  },
                  {
                    type: "clients" as ExportType,
                    title: "Base de clientes",
                    desc: "Cuentas registradas y datos de contacto",
                  },
                ] as const
              ).map((rep) => (
                <div
                  key={rep.type}
                  className="border border-slate-200/80 rounded-xl p-4 bg-[#F6F7F9] flex flex-col justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{rep.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={exportingType === rep.type}
                    onClick={() => void handleDownloadReport(rep.type)}
                    className="h-9 px-3.5 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <IconDownload size={14} />
                    {exportingType === rep.type
                      ? "Generando..."
                      : "Descargar Excel"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Perfil del Administrador */}
          <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <ProfileAvatar
                  imageUrl={profile?.profileImage}
                  size="large"
                  onImageUpdate={(newUrl) =>
                    setProfile((prev) =>
                      prev ? { ...prev, profileImage: newUrl } : prev,
                    )
                  }
                />
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {profile?.fullName || "Administrador Hurios Rally"}
                  </h2>
                  <p className="text-sm text-slate-600">{profile?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#EDF3FA] text-[#1E4068] text-[11px] font-medium">
                    {profile?.role || "ADMINISTRADOR"}
                  </span>
                </div>
              </div>

              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="h-9 px-4 rounded-lg bg-[#EEF1F5] hover:bg-slate-200/80 text-slate-800 text-xs font-medium self-start sm:self-auto cursor-pointer"
                >
                  Editar datos
                </button>
              )}
            </div>

            {profileFeedback && (
              <div className="bg-[#F0FDF4] border border-green-200 text-[#15803D] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                {profileFeedback}
              </div>
            )}

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Celular
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Dirección de sede
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="h-9 px-4 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium cursor-pointer"
                  >
                    {savingProfile ? "Guardando..." : "Guardar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="h-9 px-4 rounded-lg bg-[#EEF1F5] text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="bg-[#F6F7F9] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Responsable</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {profile?.fullName || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#F6F7F9] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Celular</dt>
                  <dd className="font-mono-num font-medium text-slate-900 mt-0.5">
                    {profile?.phone || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#F6F7F9] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Dirección</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {profile?.address || "Av. 22 de Agosto 1012, Comas"}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminProfile;
