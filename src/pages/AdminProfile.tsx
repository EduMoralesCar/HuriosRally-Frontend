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
import { getRole, getToken } from "../utils/token";
import { useAdminSessionTimeout } from "../hooks/useAdminSessionTimeout";
import {
  IconArrowRight,
  IconCheck,
  IconDownload,
  IconRefresh,
  IconSend,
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
      navigate("/login", { replace: true });
      return;
    }
    if (getRole() !== "ADMINISTRADOR") {
      navigate("/", { replace: true });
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
        color: "#0a7cff",
        count: totals.card.count,
        amount: totals.card.amount,
        pct: Math.round((totals.card.amount / grandTotal) * 100),
      },
      {
        key: "yape" as const,
        label: "Yape",
        color: "#5fb0ff",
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
          ? "Reportes Excel y configuración de cuenta"
          : "Resumen comercial e inteligencia operativa"
      }
      subtitle={
        activeTab === "profile"
          ? `Administrador: ${profile?.fullName || profile?.email || "Hurios Rally"}`
          : `Administrador: ${profile?.fullName || profile?.email || "Hurios Rally"} — Ventas, rotación de inventario y promociones`
      }
      headerActions={
        <button
          type="button"
          onClick={() => void loadDashboardData(true)}
          disabled={refreshing}
          className="btn-outline-dark h-9 px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <IconRefresh size={14} className={refreshing ? "animate-spin" : ""} />
          <span>Actualizar datos</span>
        </button>
      }
    >
      {error && (
        <div className="bg-[#2a1215] border border-[#ef4444]/40 rounded-xl p-4 text-sm text-[#ff8a8a]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-10 text-center text-sm text-[#7d8da1]">
          Cargando panel administrativo...
        </div>
      ) : activeTab === "dashboard" ? (
        <div className="space-y-6">
          {/* Segmentadores BI de 4 columnas */}
          <section className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
                <div>
                  <label className="block text-xs font-medium text-[#a9b8ca] mb-1.5">
                    Periodo de ventas
                  </label>
                  <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
                    className="w-full h-10 px-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  >
                    <option value="all">Todo el historial</option>
                    <option value="today">Hoy</option>
                    <option value="7d">Últimos 7 días</option>
                    <option value="30d">Últimos 30 días</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#a9b8ca] mb-1.5">
                    Categoría de repuesto
                  </label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full h-10 px-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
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
                  <label className="block text-xs font-medium text-[#a9b8ca] mb-1.5">
                    Medio de pago
                  </label>
                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                    className="w-full h-10 px-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  >
                    <option value="all">Todos los medios</option>
                    <option value="card">Tarjeta</option>
                    <option value="yape">Yape</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#a9b8ca] mb-1.5">
                    Estado de inventario
                  </label>
                  <select
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                    className="w-full h-10 px-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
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
                  className="btn-outline-dark h-10 px-4 text-xs cursor-pointer shrink-0"
                >
                  Restablecer filtros
                </button>
              )}
            </div>
          </section>

          {/* 4 Tarjetas KPI sobrias (sin bordes de colores ni iconos decorativos) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-5">
              <span className="text-xs font-medium text-[#7d8da1]">
                Ingresos por ventas
              </span>
              <p className="font-mono-num text-2xl font-semibold text-[#f2f6fb] mt-2">
                {formatCurrency(totalRevenue)}
              </p>
              <p className="font-mono-num text-xs text-[#a9b8ca] mt-2">
                Ticket prom.: {formatCurrency(averageTicket)}
              </p>
            </div>

            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-5">
              <span className="text-xs font-medium text-[#7d8da1]">
                Órdenes procesadas
              </span>
              <p className="font-mono-num text-2xl font-semibold text-[#f2f6fb] mt-2">
                {totalOrders}
              </p>
              <p className="text-xs text-[#4cc38a] font-medium mt-2">
                Transacciones confirmadas
              </p>
            </div>

            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-5">
              <span className="text-xs font-medium text-[#7d8da1]">
                Repuestos vendidos
              </span>
              <p className="font-mono-num text-2xl font-semibold text-[#f2f6fb] mt-2">
                {totalUnitsSold}{" "}
                <span className="text-sm font-normal text-[#7d8da1]">uds.</span>
              </p>
              <p className="font-mono-num text-xs text-[#a9b8ca] mt-2">
                Promedio:{" "}
                {totalOrders > 0 ? (totalUnitsSold / totalOrders).toFixed(1) : "0.0"} uds. / orden
              </p>
            </div>

            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-5">
              <span className="text-xs font-medium text-[#7d8da1]">
                Capital en inventario
              </span>
              <p className="font-mono-num text-2xl font-semibold text-[#f2f6fb] mt-2">
                {formatCurrency(inventoryValuation)}
              </p>
              <div className="flex items-center justify-between text-xs mt-2">
                <span className="font-mono-num text-[#a9b8ca]">
                  {totalStockUnits} uds.
                </span>
                {criticalCount > 0 && (
                  <span className="font-mono-num font-medium text-[#fcd34d] bg-[#241b0b] border border-[#f59e0b]/35 px-2 py-0.5 rounded">
                    {criticalCount} críticos
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Fila de Gráficas BI: Columnas de Ingresos (2 cols) + Donut SVG Medio de Pago (1 col) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#0e1621] rounded-xl border border-white/[0.08] p-6 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                <div>
                  <h2 className="text-base font-semibold text-[#f2f6fb]">
                    Evolución de ingresos diarios
                  </h2>
                  <p className="text-xs text-[#7d8da1] mt-0.5">
                    Ingresos en Soles (S/) registrados en fechas activas; el pico máximo se resalta en azul
                  </p>
                </div>
                <span className="font-mono-num text-xs font-medium text-[#5fb0ff] bg-[#0a121d] border border-[#2a384a] px-2.5 py-1 rounded">
                  {revenueByDateSeries.list.length} días activos
                </span>
              </div>

              {revenueByDateSeries.list.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#7d8da1]">
                  No hay ventas registradas para los filtros seleccionados.
                </div>
              ) : (
                <div className="pt-6 relative">
                  <div className="relative h-56 flex items-end justify-around gap-3 border-b border-[#2a384a] pb-2 px-2">
                    {/* Guías horizontales sutiles */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between"
                    >
                      <div className="border-t border-dashed border-white/[0.06]" />
                      <div className="border-t border-dashed border-white/[0.06]" />
                      <div className="border-t border-dashed border-white/[0.06]" />
                    </div>

                    {revenueByDateSeries.list.map((point) => {
                      const heightPct = Math.max(
                        10,
                        Math.round((point.revenue / revenueByDateSeries.maxRev) * 100),
                      );
                      const isPeak =
                        point.revenue > 0 &&
                        point.revenue === revenueByDateSeries.maxRev;
                      return (
                        <div
                          key={point.label}
                          className="relative z-10 flex-1 flex flex-col items-center justify-end h-full group"
                        >
                          <span
                            className={`font-mono-num text-[11px] font-semibold mb-1.5 ${
                              isPeak ? "text-[#5fb0ff]" : "text-[#a9b8ca]"
                            }`}
                          >
                            S/ {point.revenue.toFixed(0)}
                          </span>
                          <div className="w-full max-w-[52px] bg-[#0a121d] rounded-t-md h-40 flex items-end overflow-hidden border border-white/[0.06]">
                            <div
                              className={`w-full rounded-t-md transition-[height,background-color] duration-300 ${
                                isPeak
                                  ? "bg-[#0a7cff]"
                                  : "bg-[#1c2a3e] group-hover:bg-[#2a3f5c]"
                              }`}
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
                        <p className="text-xs font-medium text-[#d5dfeb]">
                          {point.label}
                        </p>
                        <p className="font-mono-num text-[11px] text-[#7d8da1]">
                          {point.orders} {point.orders === 1 ? "orden" : "órdenes"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Donut SVG Interactivo */}
            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-6 flex flex-col justify-between">
              <div className="pb-4 border-b border-white/[0.08]">
                <h2 className="text-base font-semibold text-[#f2f6fb]">
                  Ingresos por medio de pago
                </h2>
                <p className="text-xs text-[#7d8da1] mt-0.5">
                  Haz clic en un método para segmentar el resumen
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
                      stroke="#1c2a3e"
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
                    <span className="text-[11px] font-medium text-[#7d8da1]">
                      Total
                    </span>
                    <span className="font-mono-num text-sm font-semibold text-[#f2f6fb]">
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
                          ? "border-[#0a7cff] bg-[#0a7cff]/15 font-semibold"
                          : "border-[#2a384a] bg-[#0a121d] hover:bg-[#131e2c]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-xs shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[#f2f6fb]">{item.label}</span>
                        <span className="font-mono-num text-[#7d8da1]">
                          ({item.count})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-semibold text-[#f2f6fb]">
                          {formatCurrency(item.amount)}
                        </span>
                        <span className="font-mono-num text-[#a9b8ca] w-9 text-right">
                          {item.pct}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Desempeño por Categoría */}
          <section className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
              <div>
                <h2 className="text-base font-semibold text-[#f2f6fb]">
                  Desempeño por categoría: ingresos vs. capital en stock
                </h2>
                <p className="text-xs text-[#7d8da1] mt-0.5">
                  Selecciona una categoría para filtrar tablas y detectar oportunidades de campaña
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#a9b8ca]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-3 w-3 rounded-xs bg-[#0a7cff]" />
                  Ventas (S/)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="h-3 w-3 rounded-xs bg-[#385375]" />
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
                        ? "border-[#0a7cff] bg-[#0a7cff]/10"
                        : "border-[#2a384a] bg-[#0a121d] hover:bg-[#131e2c]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-[#f2f6fb]">
                        {row.category}
                      </span>
                      <span className="font-mono-num text-[#7d8da1]">
                        Vendidos: <strong className="text-[#f2f6fb]">{row.unitsSold}</strong> | Stock:{" "}
                        <strong className="text-[#f2f6fb]">{row.stockUnits}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] mb-1.5">
                      <span className="w-14 text-[#a9b8ca] shrink-0">Ventas:</span>
                      <div className="flex-1 bg-[#1c2a3e] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#0a7cff] h-full rounded-full"
                          style={{
                            width: `${Math.max(revWidth, row.revenue > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono-num font-semibold text-[#5fb0ff]">
                        S/ {row.revenue.toFixed(0)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="w-14 text-[#a9b8ca] shrink-0">Stock:</span>
                      <div className="flex-1 bg-[#1c2a3e] h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#385375] h-full rounded-full"
                          style={{
                            width: `${Math.max(stockWidth, row.stockValue > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono-num font-medium text-[#d5dfeb]">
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
            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.08]">
                <h2 className="text-base font-semibold text-[#f2f6fb]">
                  Top repuestos con mayor rotación
                </h2>
                <p className="text-xs text-[#7d8da1] mt-0.5">
                  Productos líderes en unidades comercializadas e ingresos
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0a121d] text-[#a9b8ca] border-b border-white/[0.08]">
                      <th className="py-3 px-4 font-medium">Repuesto</th>
                      <th className="py-3 px-3 font-medium">Categoría</th>
                      <th className="py-3 px-3 font-medium text-center">Vendidos</th>
                      <th className="py-3 px-3 font-medium text-center">Stock</th>
                      <th className="py-3 px-4 font-medium text-right">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {topSellers.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-medium text-[#f2f6fb]">
                          {p.name}
                        </td>
                        <td className="py-3 px-3 text-[#a9b8ca]">
                          {p.category || "General"}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-semibold text-[#5fb0ff]">
                          {p.unitsSold} uds.
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-mono-num font-medium border ${
                              p.stock <= 5
                                ? "bg-[#241b0b] border-[#f59e0b]/35 text-[#fcd34d]"
                                : "bg-[#0a121d] border-[#2a384a] text-[#d5dfeb]"
                            }`}
                          >
                            {p.stock} uds.
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#f2f6fb]">
                          {formatCurrency(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.08]">
                <h2 className="text-base font-semibold text-[#f2f6fb]">
                  Sugerencias de promoción (baja rotación)
                </h2>
                <p className="text-xs text-[#7d8da1] mt-0.5">
                  Repuestos con inventario amplio disponibles para campañas
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0a121d] text-[#a9b8ca] border-b border-white/[0.08]">
                      <th className="py-3 px-4 font-medium">Repuesto</th>
                      <th className="py-3 px-3 font-medium text-center">Stock</th>
                      <th className="py-3 px-3 font-medium text-center">Ventas</th>
                      <th className="py-3 px-3 font-medium text-right">Precio</th>
                      <th className="py-3 px-4 font-medium text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {promotionCandidates.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-medium text-[#f2f6fb]">
                          {p.name}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-semibold text-[#d5dfeb]">
                          {p.stock} uds.
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num text-[#7d8da1]">
                          {p.unitsSold} uds.
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-medium text-[#f2f6fb]">
                          {formatCurrency(p.price)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectCandidateForPromo(p)}
                            className="btn-primary px-2.5 py-1 text-[11px] cursor-pointer"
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

          {/* Fila inferior: Emisor Promociones + Tarjeta ML (1 col) y Ventas Recientes (2 cols) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="space-y-6">
              <form
                id="panel-promociones-admin"
                onSubmit={handleSendPromotion}
                className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-6 space-y-4"
              >
                <div className="pb-3 border-b border-white/[0.08]">
                  <h2 className="text-base font-semibold text-[#f2f6fb]">
                    Difusión de promoción
                  </h2>
                  <p className="text-xs text-[#7d8da1] mt-0.5">
                    Publica avisos visibles en la tienda para clientes
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                    Producto vinculado
                  </label>
                  <select
                    value={promoProductId}
                    onChange={(e) => setPromoProductId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-xs text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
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
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                    Mensaje para el cliente
                  </label>
                  <textarea
                    rows={3}
                    value={promoMessage}
                    onChange={(e) => setPromoMessage(e.target.value)}
                    placeholder="Ej. Descuento especial de 15% en kit de arrastre"
                    className="w-full p-3 bg-[#0a121d] border border-[#2a384a] rounded-lg text-xs text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingPromo || !promoMessage.trim()}
                  className="btn-primary w-full h-10 text-xs inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <IconSend size={14} />
                  {sendingPromo ? "Publicando..." : "Emitir promoción"}
                </button>

                {promoStatus && (
                  <p className="text-xs font-medium text-[#4cc38a] bg-[#0f241c] border border-[#4cc38a]/35 px-3 py-2 rounded-lg">
                    {promoStatus}
                  </p>
                )}
              </form>

              {/* Resumen del motor ML */}
              <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-medium text-[#5fb0ff]">
                    Motor ML v2.1 · Hash 3e43fb2482f6
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4cc38a]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                    Operativo
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#f2f6fb]">
                  Regresión Logística Multiclase
                </p>
                <p className="font-mono-num text-xs text-[#a9b8ca]">
                  CV F1 96.57% · Test F1 95.23% · Bot +51 937 395 986
                </p>
                <Link
                  to="/clasificador-ml"
                  className="btn-outline-dark w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
                >
                  Abrir bandeja ML y WhatsApp
                  <IconArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {/* Transacciones */}
              <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] overflow-hidden">
                <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#f2f6fb]">
                      Registro de transacciones recientes
                    </h2>
                    <p className="text-xs text-[#7d8da1] mt-0.5">
                      Compras procesadas y registradas en almacén
                    </p>
                  </div>
                  <Link
                    to="/boletas-facturas"
                    className="text-xs font-semibold text-[#5fb0ff] hover:text-[#93c5fd] hover:underline"
                  >
                    Ver historial completo
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0a121d] text-[#a9b8ca] border-b border-white/[0.08]">
                        <th className="py-3 px-4 font-medium">Orden</th>
                        <th className="py-3 px-3 font-medium">Cliente</th>
                        <th className="py-3 px-3 font-medium">Detalle</th>
                        <th className="py-3 px-3 font-medium">Pago</th>
                        <th className="py-3 px-4 font-medium text-right">Importe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredSales.slice(0, 7).map((sale) => (
                        <tr key={sale.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-mono-num font-semibold text-[#f2f6fb]">
                            #{sale.id}
                          </td>
                          <td className="py-3 px-3 font-medium text-[#e6edf5]">
                            {sale.fullName || "Cliente Web"}
                          </td>
                          <td className="py-3 px-3 text-[#a9b8ca] max-w-xs truncate">
                            {(sale.items || [])
                              .map(
                                (i) =>
                                  `${i.quantity}x ${i.product?.name || "Repuesto"}`,
                              )
                              .join(", ") || "Repuestos"}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-[#0a121d] border border-[#2a384a] text-[#5fb0ff] font-medium">
                              {sale.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#f2f6fb]">
                            {formatCurrency(sale.total)}
                          </td>
                        </tr>
                      ))}
                      {filteredSales.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-8 text-center text-xs text-[#7d8da1]"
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
              <div className="bg-[#0e1621] rounded-xl border border-white/[0.08] p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#f2f6fb]">
                  Últimas valoraciones de clientes
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {reviews.slice(0, 4).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-lg bg-[#0a121d] border border-[#2a384a] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#f2f6fb] truncate">
                          {rev.productName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <IconStar
                              key={s}
                              size={12}
                              filled={s <= rev.rating}
                              className={
                                s <= rev.rating ? "text-[#eab308]" : "text-[#2a384a]"
                              }
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-xs text-[#a9b8ca] line-clamp-2">
                        {rev.comment}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#7d8da1]">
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
        /* Tab Reportes y cuenta */
        <div className="space-y-6">
          <section className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#f2f6fb]">
                Exportación de reportes Excel (.xlsx)
              </h2>
              <p className="text-xs text-[#7d8da1] mt-0.5">
                Descarga libros estructurados directamente desde PostgreSQL
              </p>
            </div>

            {exportStatus && (
              <div className="bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] px-3.5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 w-full">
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
                  className="border border-[#2a384a] rounded-xl p-4 bg-[#0a121d] flex flex-col justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[#f2f6fb]">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-[#a9b8ca] mt-1">{rep.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={exportingType === rep.type}
                    onClick={() => void handleDownloadReport(rep.type)}
                    className="btn-primary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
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

          <section className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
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
                  <h2 className="text-lg font-semibold text-[#f2f6fb]">
                    {profile?.fullName || "Administrador Hurios Rally"}
                  </h2>
                  <p className="text-sm text-[#a9b8ca]">{profile?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#0a7cff]/15 border border-[#0a7cff]/35 text-[#5fb0ff] text-[11px] font-medium">
                    {profile?.role || "ADMINISTRADOR"}
                  </span>
                </div>
              </div>

              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="btn-outline-dark h-9 px-4 text-xs self-start sm:self-auto cursor-pointer"
                >
                  Editar datos
                </button>
              )}
            </div>

            {profileFeedback && (
              <div className="bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                {profileFeedback}
              </div>
            )}

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Celular
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                    className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#d5dfeb] mb-1.5">
                    Dirección de sede
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-primary h-9 px-4 text-xs cursor-pointer"
                  >
                    {savingProfile ? "Guardando..." : "Guardar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="btn-outline-dark h-9 px-4 text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                  <dt className="text-xs text-[#7d8da1]">Responsable</dt>
                  <dd className="font-medium text-[#f2f6fb] mt-0.5">
                    {profile?.fullName || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                  <dt className="text-xs text-[#7d8da1]">Celular</dt>
                  <dd className="font-mono-num font-medium text-[#f2f6fb] mt-0.5">
                    {profile?.phone || "No registrado"}
                  </dd>
                </div>
                <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5">
                  <dt className="text-xs text-[#7d8da1]">Dirección</dt>
                  <dd className="font-medium text-[#f2f6fb] mt-0.5">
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
