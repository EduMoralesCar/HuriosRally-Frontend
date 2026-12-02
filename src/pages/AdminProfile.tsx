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
  IconDashboard,
  IconDownload,
  IconPackage,
  IconReceipt,
  IconRefresh,
  IconSend,
  IconShoppingCart,
  IconStar,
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
  const [searchParams] = useSearchParams();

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

  // Reportes Excel & perfil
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

  // Combinar ventas backend + espejo local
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

  // Stock ajustado en vivo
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

  const totalUnitsSold = useMemo(
    () =>
      filteredSales.reduce(
        (acc, s) =>
          acc +
          (s.items || []).reduce((sum, it) => {
            if (categoryFilter !== "all") {
              const pid = it.product?.id;
              const prod = pid ? productById.get(pid) : undefined;
              if ((prod?.category || "").toLowerCase() !== categoryFilter.toLowerCase()) {
                return sum;
              }
            }
            return sum + (Number(it.quantity) || 0);
          }, 0),
        0,
      ),
    [filteredSales, categoryFilter, productById],
  );

  const inventoryValuation = useMemo(
    () =>
      filteredProducts.reduce(
        (acc, p) => acc + (Number(p.price) || 0) * Math.max(0, Number(p.stock) || 0),
        0,
      ),
    [filteredProducts],
  );

  const totalStockUnits = useMemo(
    () =>
      filteredProducts.reduce((acc, p) => acc + Math.max(0, Number(p.stock) || 0), 0),
    [filteredProducts],
  );

  const criticalCount = useMemo(
    () => filteredProducts.filter((p) => (p.stock ?? 0) <= 5).length,
    [filteredProducts],
  );

  // Gráfica 1: Evolución de Ingresos por Fecha
  const revenueByDateSeries = useMemo(() => {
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

  // Gráfica 2: Donut por Medio de Pago (Tarjeta vs Yape)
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
        label: "Tarjeta",
        color: "#27557a",
        count: totals.card.count,
        amount: totals.card.amount,
        pct: Math.round((totals.card.amount / grandTotal) * 100),
      },
      {
        key: "yape" as const,
        label: "Yape",
        color: "#4a8db7",
        count: totals.yape.count,
        amount: totals.yape.amount,
        pct: Math.round((totals.yape.amount / grandTotal) * 100),
      },
    ];
  }, [filteredSales]);

  // Gráfica 3: Desempeño por Categoría (Ventas vs Capital en Stock)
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
      .slice(0, 8);
    const maxMetric = Math.max(...rows.map((r) => Math.max(r.revenue, r.stockValue)), 1);
    return { rows, maxMetric };
  }, [adjustedProducts, filteredSales, productById]);

  // Tablas BI: Top Rotación y Candidatos a Promoción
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
      `Promoción en ${prod.name}: 15% de descuento por tiempo limitado (S/ ${discounted}). Unidades disponibles en stock.`,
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

      setPromoStatus("Campaña difundida en tiempo real a todos los clientes conectados.");
      setPromoMessage("");
      setPromoProductId("");
      setTimeout(() => setPromoStatus(null), 4000);
    } catch {
      setPromoStatus("No se pudo publicar la promoción en este momento.");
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
      setProfileFeedback("Datos de administrador actualizados.");
      await loadDashboardData(true);
      setTimeout(() => setProfileFeedback(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar perfil");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetFilters = () => {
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
      title={
        activeTab === "profile"
          ? "Reportes Excel y Configuración de Cuenta"
          : "Panel de Inteligencia Comercial y Control en Tiempo Real"
      }
      subtitle={
        activeTab === "profile"
          ? `Administrador: ${profile?.fullName || profile?.email || "Hurios Rally"}`
          : `Administrador: ${profile?.fullName || profile?.email || "Hurios Rally"} — Análisis de ingresos, rotación de inventario y difusión de promociones`
      }
      headerActions={
        <button
          type="button"
          onClick={() => void loadDashboardData(true)}
          disabled={refreshing}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-[#F3F9FF] text-xs font-medium text-[#27557a] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <IconRefresh size={14} className={refreshing ? "animate-spin" : ""} />
          <span>Actualizar datos</span>
        </button>
      }
    >
      {error && (
        <div className="bg-[#FEF2F2] border border-red-200 rounded-xl p-4 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center text-sm text-slate-500">
          Cargando panel administrativo...
        </div>
      ) : activeTab === "dashboard" ? (
        <div className="space-y-6">
          {/* Barra de Segmentadores BI de 4 columnas */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Periodo de ventas
                  </label>
                  <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
                    className="w-full h-10 px-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                  >
                    <option value="all">Todo el historial</option>
                    <option value="today">Hoy</option>
                    <option value="7d">Últimos 7 días</option>
                    <option value="30d">Últimos 30 días</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Categoría de repuesto
                  </label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                  >
                    <option value="all">Todas las categorías</option>
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Medio de pago
                  </label>
                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                    className="w-full h-10 px-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                  >
                    <option value="all">Todos los medios</option>
                    <option value="card">Tarjeta</option>
                    <option value="yape">Yape</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Estado de inventario
                  </label>
                  <select
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                    className="w-full h-10 px-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                  >
                    <option value="all">Todos los productos</option>
                    <option value="critical">Stock crítico (1 a 5 uds.)</option>
                    <option value="normal">Stock óptimo (&gt; 5 uds.)</option>
                    <option value="out">Agotados (0 uds.)</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-10 px-4 text-xs font-medium text-[#27557a] bg-[#EBF3FA] hover:bg-[#E3E8F6] rounded-lg transition-colors duration-150 cursor-pointer shrink-0"
                >
                  Restablecer filtros
                </button>
              )}
            </div>
          </section>

          {/* 4 Tarjetas KPI estilo FullStack en monocromo azul corporativo */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200/80 border-l-4 border-l-[#27557a] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Ingresos por ventas
                </span>
                <IconDashboard size={17} className="text-[#27557a]" />
              </div>
              <p className="font-mono-num text-2xl font-semibold text-[#0C1424] mt-2">
                {formatCurrency(totalRevenue)}
              </p>
              <p className="font-mono-num text-xs text-slate-500 mt-2">
                Ticket prom.: {formatCurrency(averageTicket)}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 border-l-4 border-l-[#3b7097] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Órdenes procesadas
                </span>
                <IconReceipt size={17} className="text-[#3b7097]" />
              </div>
              <p className="font-mono-num text-2xl font-semibold text-[#0C1424] mt-2">
                {totalOrders}
              </p>
              <p className="text-xs text-[#15803D] font-medium mt-2">
                Transacciones confirmadas
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 border-l-4 border-l-[#4a8db7] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Repuestos vendidos
                </span>
                <IconShoppingCart size={17} className="text-[#4a8db7]" />
              </div>
              <p className="font-mono-num text-2xl font-semibold text-[#0C1424] mt-2">
                {totalUnitsSold}{" "}
                <span className="text-sm font-normal text-slate-500">uds.</span>
              </p>
              <p className="font-mono-num text-xs text-slate-500 mt-2">
                Promedio:{" "}
                {totalOrders > 0 ? (totalUnitsSold / totalOrders).toFixed(1) : "0.0"} uds. / orden
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 border-l-4 border-l-[#3B5180] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Capital en inventario
                </span>
                <IconPackage size={17} className="text-[#3B5180]" />
              </div>
              <p className="font-mono-num text-2xl font-semibold text-[#0C1424] mt-2">
                {formatCurrency(inventoryValuation)}
              </p>
              <div className="flex items-center justify-between text-xs mt-2">
                <span className="font-mono-num text-slate-500">
                  {totalStockUnits} uds.
                </span>
                {criticalCount > 0 && (
                  <span className="font-mono-num font-medium text-[#B45309] bg-[#FFFBEB] px-2 py-0.5 rounded">
                    {criticalCount} críticos
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Fila de Gráficas BI: Columnas de Ingresos (2 cols) + Donut SVG Medio de Pago (1 col) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-[#27557a]">
                    Evolución de ingresos y volumen de ventas
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ingresos diarios en Soles (S/) registrados en las fechas activas del periodo
                  </p>
                </div>
                <span className="font-mono-num text-xs font-medium text-[#27557a] bg-[#EBF3FA] px-2.5 py-1 rounded">
                  {revenueByDateSeries.list.length} días activos
                </span>
              </div>

              {revenueByDateSeries.list.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  No hay ventas registradas para los filtros seleccionados.
                </div>
              ) : (
                <div className="pt-6">
                  <div className="h-56 flex items-end justify-around gap-3 border-b border-slate-200 pb-2 px-2">
                    {revenueByDateSeries.list.map((point) => {
                      const heightPct = Math.max(
                        10,
                        Math.round((point.revenue / revenueByDateSeries.maxRev) * 100),
                      );
                      return (
                        <div
                          key={point.label}
                          className="flex-1 flex flex-col items-center justify-end h-full group"
                        >
                          <span className="font-mono-num text-[11px] font-semibold text-[#27557a] mb-1.5">
                            S/ {point.revenue.toFixed(0)}
                          </span>
                          <div className="w-full max-w-[52px] bg-[#F3F9FF] rounded-t-md h-40 flex items-end overflow-hidden border border-slate-100">
                            <div
                              className="w-full bg-[#27557a] group-hover:bg-[#3b7097] transition-[height,background-color] duration-300 rounded-t-md"
                              style={{ height: `${heightPct}%` }}
                              title={`${point.label}: ${formatCurrency(point.revenue)} (${point.orders} órdenes)`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-around gap-3 pt-2 px-2">
                    {revenueByDateSeries.list.map((point) => (
                      <div key={point.label} className="flex-1 text-center">
                        <p className="text-xs font-medium text-[#0C1424]">
                          {point.label}
                        </p>
                        <p className="font-mono-num text-[11px] text-slate-500">
                          {point.orders} {point.orders === 1 ? "orden" : "órdenes"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Donut SVG Interactivo estilo FullStack */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-6 flex flex-col justify-between">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-[#27557a]">
                  Ingresos por medio de pago
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Haz clic en un método para segmentar el dashboard
                </p>
              </div>

              <div className="my-4 flex items-center justify-center">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 36 36">
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      stroke="#E3E8F6"
                      strokeWidth="3.8"
                    />
                    {(() => {
                      let accumulated = 0;
                      return paymentDistribution.map((slice) => {
                        const dash = `${slice.pct} ${100 - slice.pct}`;
                        const offset = 100 - accumulated;
                        accumulated += slice.pct;
                        return (
                          <circle
                            key={slice.key}
                            cx="18"
                            cy="18"
                            r="15.915"
                            fill="transparent"
                            stroke={slice.color}
                            strokeWidth="3.8"
                            strokeDasharray={dash}
                            strokeDashoffset={offset}
                          />
                        );
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] font-medium text-slate-500">
                      Total
                    </span>
                    <span className="font-mono-num text-sm font-semibold text-[#27557a]">
                      S/ {totalRevenue.toFixed(0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {paymentDistribution.map((item) => {
                  const isSelected = paymentFilter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setPaymentFilter(isSelected ? "all" : item.key)
                      }
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? "border-[#27557a] bg-[#EBF3FA] font-semibold"
                          : "border-slate-200/80 hover:bg-[#F3F9FF]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-xs shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[#0C1424]">{item.label}</span>
                        <span className="font-mono-num text-slate-400">
                          ({item.count})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-semibold text-[#0C1424]">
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
          </section>

          {/* Desempeño por Categoría en grid 2 columnas */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-[#27557a]">
                  Desempeño por categoría: ingresos generados vs. capital en stock
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selecciona una categoría para filtrar tablas y detectar oportunidades de campaña
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-3 w-3 rounded-xs bg-[#27557a]" />
                  Ventas (S/)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-3 w-3 rounded-xs bg-[#93c5fd]" />
                  Capital en stock (S/)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryAnalytics.rows.map((row) => {
                const revWidth = Math.round(
                  (row.revenue / categoryAnalytics.maxMetric) * 100,
                );
                const stockWidth = Math.round(
                  (row.stockValue / categoryAnalytics.maxMetric) * 100,
                );
                const active =
                  categoryFilter.toLowerCase() === row.category.toLowerCase();

                return (
                  <button
                    key={row.category}
                    type="button"
                    onClick={() =>
                      setCategoryFilter(active ? "all" : row.category)
                    }
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors duration-150 cursor-pointer ${
                      active
                        ? "border-[#27557a] bg-[#EBF3FA]/70"
                        : "border-slate-200/80 hover:bg-[#F3F9FF]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-[#0C1424]">
                        {row.category}
                      </span>
                      <span className="font-mono-num text-slate-500">
                        Vendidos: <strong className="text-[#0C1424]">{row.unitsSold}</strong> | Stock:{" "}
                        <strong className="text-[#0C1424]">{row.stockUnits}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] mb-1.5">
                      <span className="w-14 text-slate-500 shrink-0">Ventas:</span>
                      <div className="flex-1 bg-[#F3F9FF] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#27557a] h-full rounded-full"
                          style={{
                            width: `${Math.max(revWidth, row.revenue > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono-num font-semibold text-[#27557a]">
                        S/ {row.revenue.toFixed(0)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="w-14 text-slate-500 shrink-0">Stock:</span>
                      <div className="flex-1 bg-[#F3F9FF] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#93c5fd] h-full rounded-full"
                          style={{
                            width: `${Math.max(stockWidth, row.stockValue > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono-num font-medium text-slate-600">
                        S/ {row.stockValue.toFixed(0)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Matriz de Decisiones Comerciales */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-[#27557a]">
                  Top repuestos con mayor rotación
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Productos líderes en unidades comercializadas e ingresos
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F3F9FF] text-slate-600 border-b border-slate-200">
                      <th className="py-3 px-4 font-medium">Repuesto</th>
                      <th className="py-3 px-3 font-medium">Categoría</th>
                      <th className="py-3 px-3 font-medium text-center">Vendidos</th>
                      <th className="py-3 px-3 font-medium text-center">Stock</th>
                      <th className="py-3 px-4 font-medium text-right">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topSellers.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F3F9FF]/60">
                        <td className="py-3 px-4 font-medium text-[#0C1424]">
                          {p.name}
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {p.category || "General"}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-semibold text-[#27557a]">
                          {p.unitsSold} uds.
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-mono-num font-medium ${
                              p.stock <= 5
                                ? "bg-[#FFFBEB] text-[#B45309]"
                                : "bg-[#EBF3FA] text-[#27557a]"
                            }`}
                          >
                            {p.stock} uds.
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0C1424]">
                          {formatCurrency(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-[#27557a]">
                  Sugerencias de promoción (sobrestock / baja rotación)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Repuestos con inventario amplio recomendados para campañas
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F3F9FF] text-slate-600 border-b border-slate-200">
                      <th className="py-3 px-4 font-medium">Repuesto</th>
                      <th className="py-3 px-3 font-medium text-center">Stock</th>
                      <th className="py-3 px-3 font-medium text-center">Ventas</th>
                      <th className="py-3 px-3 font-medium text-right">Precio</th>
                      <th className="py-3 px-4 font-medium text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {promotionCandidates.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F3F9FF]/60">
                        <td className="py-3 px-4 font-medium text-[#0C1424]">
                          {p.name}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-semibold text-[#0C1424]">
                          {p.stock} uds.
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num text-slate-500">
                          {p.unitsSold} uds.
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-medium text-[#0C1424]">
                          {formatCurrency(p.price)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCandidateForPromo(p)}
                            className="px-2.5 py-1 rounded bg-[#27557a] hover:bg-[#1e4361] text-white font-medium text-[11px] cursor-pointer"
                          >
                            Promocionar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Fila inferior: Emisor Promociones + Clasificador ML (1 col) y Ventas Recientes (2 cols) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="space-y-6">
              <form
                id="panel-promociones-admin"
                onSubmit={handleSendPromotion}
                className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4"
              >
                <div className="pb-3 border-b border-slate-100">
                  <h2 className="text-base font-semibold text-[#27557a]">
                    Difusión de promoción en tiempo real
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Notificación instantánea hacia el catálogo público
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Producto vinculado
                  </label>
                  <select
                    value={promoProductId}
                    onChange={(e) => setPromoProductId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-xs text-[#0C1424] outline-none focus:border-[#27557a]"
                  >
                    <option value="">Catálogo general</option>
                    {adjustedProducts.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.name} — {formatCurrency(p.price)} ({p.stock ?? 0} uds.)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mensaje para el cliente
                  </label>
                  <textarea
                    rows={3}
                    value={promoMessage}
                    onChange={(e) => setPromoMessage(e.target.value)}
                    placeholder="Ej. Descuento especial de 15% en kit de arrastre"
                    className="w-full p-3 bg-[#F3F9FF] border border-slate-300 rounded-lg text-xs text-[#0C1424] outline-none focus:border-[#27557a]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingPromo || !promoMessage.trim()}
                  className="w-full h-10 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <IconSend size={14} />
                  {sendingPromo ? "Publicando..." : "Emitir promoción en vivo"}
                </button>

                {promoStatus && (
                  <p className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-3 py-2 rounded-lg">
                    {promoStatus}
                  </p>
                )}
              </form>

              {/* Tarjeta Monitor ML PROY */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-medium text-[#27557a]">
                    Modelo v2.1.0-PROY-20261124
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#15803D]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                    Activo
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0C1424]">
                  Regresión Logística Multiclase
                </p>
                <p className="font-mono-num text-xs text-slate-600">
                  CV F1 96.57% · Test F1 95.23% · Bot +51 937 395 986
                </p>
                <Link
                  to="/clasificador-ml"
                  className="w-full h-9 rounded-lg bg-[#EBF3FA] hover:bg-[#27557a] text-[#27557a] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
                >
                  Abrir bandeja ML y WhatsApp
                  <IconArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {/* Transacciones en vivo */}
              <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#27557a]">
                      Registro de transacciones en tiempo real
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Compras procesadas reflejadas automáticamente
                    </p>
                  </div>
                  <Link
                    to="/boletas-facturas"
                    className="text-xs font-semibold text-[#27557a] hover:underline"
                  >
                    Ver historial completo
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F3F9FF] text-slate-600 border-b border-slate-200">
                        <th className="py-3 px-4 font-medium">Orden</th>
                        <th className="py-3 px-3 font-medium">Cliente</th>
                        <th className="py-3 px-3 font-medium">Detalle</th>
                        <th className="py-3 px-3 font-medium">Pago</th>
                        <th className="py-3 px-4 font-medium text-right">Importe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSales.slice(0, 7).map((sale) => (
                        <tr key={sale.id} className="hover:bg-[#F3F9FF]/60">
                          <td className="py-3 px-4 font-mono-num font-semibold text-[#0C1424]">
                            #{sale.id}
                          </td>
                          <td className="py-3 px-3 font-medium text-[#0C1424]">
                            {sale.fullName || "Cliente Web"}
                          </td>
                          <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                            {(sale.items || [])
                              .map(
                                (i) =>
                                  `${i.quantity}x ${i.product?.name || "Repuesto"}`,
                              )
                              .join(", ") || "Repuestos"}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-[#EBF3FA] text-[#27557a] font-medium">
                              {sale.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#27557a]">
                            {formatCurrency(sale.total)}
                          </td>
                        </tr>
                      ))}
                      {filteredSales.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-8 text-center text-xs text-slate-500"
                          >
                            No existen transacciones con estos filtros.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Valoraciones */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#27557a]">
                  Últimas valoraciones de clientes
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {reviews.slice(0, 4).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-lg bg-[#F3F9FF] border border-slate-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0C1424] truncate">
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
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {rev.comment}
                      </p>
                      <p className="font-mono-num text-[11px] text-slate-500">
                        {rev.userName}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Tab Reportes y Perfil */
        <div className="space-y-6">
          <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#27557a]">
                Exportación de reportes Excel (.xlsx)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Descarga libros estructurados directamente desde PostgreSQL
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
                  className="border border-slate-200/80 rounded-xl p-4 bg-[#F3F9FF] flex flex-col justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[#0C1424]">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{rep.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={exportingType === rep.type}
                    onClick={() => void handleDownloadReport(rep.type)}
                    className="h-9 px-3.5 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
                  <h2 className="text-lg font-semibold text-[#0C1424]">
                    {profile?.fullName || "Administrador Hurios Rally"}
                  </h2>
                  <p className="text-sm text-slate-600">{profile?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#EBF3FA] text-[#27557a] text-[11px] font-medium">
                    {profile?.role || "ADMINISTRADOR"}
                  </span>
                </div>
              </div>

              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="h-9 px-4 rounded-lg bg-[#E3E8F6] hover:bg-[#B2C0E6]/60 text-[#27557a] text-xs font-medium self-start sm:self-auto cursor-pointer"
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
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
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
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono-num text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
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
                    className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="h-9 px-4 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium cursor-pointer"
                  >
                    {savingProfile ? "Guardando..." : "Guardar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="h-9 px-4 rounded-lg bg-[#E3E8F6] text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Responsable</dt>
                  <dd className="font-medium text-[#0C1424] mt-0.5">
                    {profile?.fullName || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Celular</dt>
                  <dd className="font-mono-num font-medium text-[#0C1424] mt-0.5">
                    {profile?.phone || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-lg p-3.5">
                  <dt className="text-xs text-slate-500">Dirección</dt>
                  <dd className="font-medium text-[#0C1424] mt-0.5">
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
