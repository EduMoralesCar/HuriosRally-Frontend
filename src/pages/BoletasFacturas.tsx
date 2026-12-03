import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import { getAllSales, getSaleById, type PaymentSale } from "../api/payments";
import { downloadSaleReceiptPDF } from "../utils/pdfGenerator";
import { getRole, getToken } from "../utils/token";
import {
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconReceipt,
  IconSearch,
} from "../components/ui/Icons";

type InvoiceRow = {
  id: number;
  number: string;
  clientName: string;
  document: string;
  type: "boleta" | "factura";
  date: string;
  total: number;
  status: string;
  paymentMethod: string;
};

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function getInvoiceType(docType?: string): "boleta" | "factura" {
  return docType?.toLowerCase() === "dni" ? "boleta" : "factura";
}

function formatDateKey(dateValue: string) {
  return new Date(dateValue).toISOString().slice(0, 10);
}

function mapSaleToInvoice(sale: PaymentSale): InvoiceRow {
  const type = getInvoiceType(sale.documentType);
  return {
    id: sale.id,
    number:
      type === "boleta"
        ? `B001-${String(sale.id).padStart(5, "0")}`
        : `F001-${String(sale.id).padStart(5, "0")}`,
    clientName:
      type === "factura"
        ? sale.companyName || sale.fullName
        : sale.fullName,
    document:
      type === "boleta" ? sale.dni || "---" : sale.ruc || "---",
    type,
    date: sale.createdAt,
    total: Number(sale.total || 0),
    status: sale.status,
    paymentMethod: sale.paymentMethod,
  };
}

export function BoletasFacturas() {
  const navigate = useNavigate();

  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [docTypeFilter, setDocTypeFilter] = useState<"all" | "boleta" | "factura">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sales, setSales] = useState<PaymentSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadId, setDownloadId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      navigate("/login", { replace: true });
      return;
    }
    if (getRole() !== "ADMINISTRADOR") {
      navigate("/", { replace: true });
      return;
    }

    const fetchSales = async () => {
      try {
        setLoading(true);
        const data = await getAllSales();
        setSales(data);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Error al cargar comprobantes",
        );
      } finally {
        setLoading(false);
      }
    };

    void fetchSales();
  }, [navigate]);

  const invoices = useMemo(
    () =>
      sales
        .map(mapSaleToInvoice)
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
    [sales],
  );

  const invoicesByDate = useMemo(() => {
    const map: Record<string, InvoiceRow[]> = {};
    for (const inv of invoices) {
      const key = formatDateKey(inv.date);
      if (!map[key]) map[key] = [];
      map[key].push(inv);
    }
    return map;
  }, [invoices]);

  const daysInVisibleMonth = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{
      iso: string | null;
      dayNum: number | null;
      count: number;
    }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, dayNum: null, count: 0 });
    }

    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      const iso = d.toISOString().slice(0, 10);
      cells.push({
        iso,
        dayNum: day,
        count: (invoicesByDate[iso] || []).length,
      });
    }

    return cells;
  }, [visibleMonth, invoicesByDate]);

  const displayedInvoices = useMemo(() => {
    let list = selectedDate
      ? invoicesByDate[selectedDate] || []
      : invoices;

    if (docTypeFilter !== "all") {
      list = list.filter((i) => i.type === docTypeFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (i) =>
          i.number.toLowerCase().includes(q) ||
          i.clientName.toLowerCase().includes(q) ||
          i.document.includes(q),
      );
    }

    return list;
  }, [selectedDate, invoicesByDate, invoices, docTypeFilter, searchQuery]);

  const handleDownload = async (invoiceId: number) => {
    try {
      setDownloadId(invoiceId);
      setError(null);
      const sale =
        sales.find((s) => s.id === invoiceId) || (await getSaleById(invoiceId));
      await downloadSaleReceiptPDF(sale);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo regenerar el comprobante PDF",
      );
    } finally {
      setDownloadId(null);
    }
  };

  const monthLabel = visibleMonth.toLocaleDateString("es-PE", {
    month: "long",
    year: "numeric",
  });

  return (
    <AdminLayout
      title="Boletas y facturas"
      subtitle="Registro histórico tributario SUNAT y descarga de comprobantes en PDF"
      headerActions={
        <span className="font-mono-num text-xs font-medium text-[#d5dfeb] bg-[#0a121d] border border-[#2a384a] px-3 py-1.5 rounded-lg">
          {invoices.length} comprobantes
        </span>
      }
    >
      {error && (
        <div className="bg-[#2a1215] border border-[#ef4444]/40 rounded-xl p-4 text-sm text-[#ff8a8a]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendario mensual */}
        <section className="lg:col-span-5 bg-[#0e1621] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#f2f6fb] capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setVisibleMonth(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1),
                  )
                }
                className="w-8 h-8 rounded-lg bg-[#0a121d] border border-[#2a384a] hover:border-[#0a7cff] flex items-center justify-center text-[#d5dfeb] cursor-pointer"
                aria-label="Mes anterior"
              >
                <IconChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setVisibleMonth(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
                  )
                }
                className="w-8 h-8 rounded-lg bg-[#0a121d] border border-[#2a384a] hover:border-[#0a7cff] flex items-center justify-center text-[#d5dfeb] cursor-pointer"
                aria-label="Mes siguiente"
              >
                <IconChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#7d8da1]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {daysInVisibleMonth.map((day, idx) => {
              if (!day.iso) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const isSelected = selectedDate === day.iso;
              const hasDocs = day.count > 0;
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDate((curr) =>
                      curr === day.iso ? null : day.iso,
                    )
                  }
                  className={`h-11 rounded-lg border flex flex-col items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? "border-[#0a7cff] bg-[#0a7cff] text-white"
                      : hasDocs
                        ? "border-[#0a7cff]/35 bg-[#0a7cff]/10 text-[#f2f6fb] hover:bg-[#0a7cff]/20"
                        : "border-white/[0.06] bg-[#0a121d] text-[#7d8da1] hover:text-[#d5dfeb] hover:border-[#2a384a]"
                  }`}
                >
                  <span className="font-mono-num text-xs font-medium">
                    {day.dayNum}
                  </span>
                  {hasDocs && (
                    <span
                      className={`font-mono-num text-[10px] ${
                        isSelected ? "text-white/90" : "text-[#5fb0ff]"
                      }`}
                    >
                      {day.count} doc
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="btn-outline-dark w-full h-9 text-xs cursor-pointer"
            >
              Ver todos los comprobantes
            </button>
          )}
        </section>

        {/* Listado y filtros */}
        <section className="lg:col-span-7 bg-[#0e1621] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <IconSearch
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d8da1]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por serie, nombre o DNI/RUC"
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#0a121d] border border-[#2a384a] text-xs text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
            </div>

            <div className="inline-flex bg-[#0a121d] border border-[#2a384a] p-0.5 rounded-lg shrink-0">
              {(
                [
                  ["all", "Todos"],
                  ["boleta", "Boletas"],
                  ["factura", "Facturas"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDocTypeFilter(key)}
                  className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ${
                    docTypeFilter === key
                      ? "bg-[#0a7cff] text-white"
                      : "text-[#a9b8ca] hover:text-[#f2f6fb]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {selectedDate && (
            <div className="text-xs text-[#d5dfeb] bg-[#0a121d] border border-[#0a7cff]/35 rounded-lg px-3 py-2 flex items-center justify-between">
              <span>
                Mostrando comprobantes del{" "}
                <strong className="font-mono-num text-[#f2f6fb]">
                  {selectedDate}
                </strong>
              </span>
              <span className="font-mono-num font-medium text-[#5fb0ff]">
                {displayedInvoices.length} encontrados
              </span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-[#7d8da1]">
              Cargando comprobantes...
            </div>
          ) : displayedInvoices.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <IconReceipt size={22} className="text-[#7d8da1] mx-auto" />
              <p className="text-sm text-[#a9b8ca]">
                No hay comprobantes emitidos para el criterio seleccionado.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[540px] overflow-y-auto pr-1">
              {displayedInvoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-semibold text-[#5fb0ff]">
                        {invoice.number}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#0a121d] border border-[#2a384a] text-[#d5dfeb] text-[11px] font-medium capitalize">
                        {invoice.type}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#0f241c] border border-[#4cc38a]/35 text-[#4cc38a] text-[11px] font-medium">
                        {invoice.status}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#f2f6fb] truncate">
                      {invoice.clientName}
                    </p>
                    <p className="font-mono-num text-xs text-[#7d8da1]">
                      Doc: {invoice.document} ·{" "}
                      {new Date(invoice.date).toLocaleDateString("es-PE")} ·{" "}
                      {invoice.paymentMethod}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
                    <span className="font-mono-num text-sm font-semibold text-[#f2f6fb]">
                      S/ {invoice.total.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      disabled={downloadId === invoice.id}
                      onClick={() => void handleDownload(invoice.id)}
                      className="btn-primary h-8 px-3 text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <IconDownload size={13} />
                      {downloadId === invoice.id ? "Generando..." : "PDF"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

export default BoletasFacturas;
