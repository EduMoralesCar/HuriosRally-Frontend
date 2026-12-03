import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { getMyOrders, getSaleById, type PaymentSale } from "../api/payments";
import { submitProductReview } from "../api/realtimeSync";
import { getUserProfile } from "../api/user";
import { getToken } from "../utils/token";
import { downloadSaleReceiptPDF } from "../utils/pdfGenerator";
import {
  IconCheck,
  IconDownload,
  IconPackage,
  IconStar,
} from "../components/ui/Icons";

function formatCurrency(value: number) {
  return `S/ ${Number(value || 0).toFixed(2)}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getDisplayDocumentType(documentType?: string) {
  return documentType?.toLowerCase() === "dni" ? "Boleta" : "Factura";
}

export function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<PaymentSale[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<PaymentSale | null>(null);
  const [reviewerName, setReviewerName] = useState("Cliente Verificado");
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewingItemId, setReviewingItemId] = useState<number | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [commentText, setCommentText] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewedItemIds, setReviewedItemIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!getToken()) {
      navigate("/login");
      return;
    }

    getUserProfile()
      .then((profile) => {
        if (profile.fullName?.trim()) setReviewerName(profile.fullName.trim());
      })
      .catch(() => {});

    void loadOrders();
  }, [navigate]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyOrders();
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar pedidos");
    } finally {
      setLoading(false);
    }
  };

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [orders],
  );

  const openOrder = async (orderId: number) => {
    try {
      setDetailsLoading(true);
      setError(null);
      setReviewingItemId(null);
      const localMatch = orders.find((o) => o.id === orderId);
      const sale = localMatch || (await getSaleById(orderId));
      setSelectedOrder(sale);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al obtener detalle del pedido",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleDownloadOrderPdf = async (order: PaymentSale) => {
    try {
      setError(null);
      await downloadSaleReceiptPDF(order);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo descargar el comprobante PDF",
      );
    }
  };

  const handleSendProductReview = async (
    itemId: number,
    productId: number,
    productName: string,
  ) => {
    if (!commentText.trim()) return;
    try {
      setSubmittingReview(true);
      await submitProductReview({
        productId,
        productName,
        userName: reviewerName,
        rating: ratingValue,
        comment: commentText.trim(),
        verifiedPurchase: true,
      });
      setReviewedItemIds((prev) => ({ ...prev, [itemId]: true }));
      setReviewingItemId(null);
      setCommentText("");
      setRatingValue(5);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo publicar la valoración",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="pb-6 border-b border-white/[0.08] mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="section-heading-bars text-2xl sm:text-3xl font-bold italic text-[#f2f6fb]">
                Mis pedidos
              </h1>
              <p className="text-sm text-[#a9b8ca] mt-1">
                Consulta tus comprobantes emitidos y valora los repuestos recibidos
              </p>
            </div>
            <button
              type="button"
              onClick={loadOrders}
              className="h-9 px-3.5 rounded-lg bg-[#0e1621] border border-[#2a384a] hover:border-[#0a7cff] text-xs font-medium text-[#d5dfeb] self-start sm:self-auto cursor-pointer"
            >
              Actualizar historial
            </button>
          </div>

          {error && (
            <div className="mb-6 bg-[#e5484d]/15 border border-[#e5484d]/40 rounded-xl p-4 text-sm text-[#ff8a8a]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-8 text-sm text-[#a9b8ca]">
              Cargando historial de pedidos...
            </div>
          ) : sortedOrders.length === 0 ? (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-10 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#131e2c] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center mx-auto">
                <IconPackage size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#f2f6fb]">
                  Aún no registras pedidos
                </h2>
                <p className="text-sm text-[#a9b8ca]">
                  Cuando completes una compra verás aquí tu comprobante y estado.
                </p>
              </div>
              <Link
                to="/products"
                className="btn-primary inline-flex items-center justify-center h-10 px-5 text-sm"
              >
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Lista de pedidos */}
              <div className="lg:col-span-5 space-y-3">
                {sortedOrders.map((order) => {
                  const selected = selectedOrder?.id === order.id;
                  return (
                    <div
                      key={order.id}
                      onClick={() => void openOrder(order.id)}
                      className={`bg-[#0e1621] border rounded-xl p-4 cursor-pointer transition-colors duration-150 ${
                        selected
                          ? "border-[#0a7cff] bg-[#131e2c]"
                          : "border-[#2a384a] hover:border-[#0a7cff]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono-num text-xs font-medium text-[#5fb0ff]">
                            Pedido #{order.id}
                          </span>
                          <p className="text-sm font-semibold text-[#f2f6fb] mt-0.5">
                            {getDisplayDocumentType(order.documentType)} ·{" "}
                            {order.status || "Pagado"}
                          </p>
                        </div>
                        <span className="font-mono-num text-base font-semibold text-[#f2f6fb]">
                          {formatCurrency(order.total)}
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#7d8da1]">
                        <span className="font-mono-num">
                          {formatDate(order.createdAt)}
                        </span>
                        <span>{order.paymentMethod}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detalle seleccionado */}
              <div className="lg:col-span-7 bg-[#0e1621] border border-[#2a384a] rounded-xl p-6">
                {detailsLoading ? (
                  <p className="text-sm text-[#a9b8ca]">
                    Cargando detalle del pedido...
                  </p>
                ) : !selectedOrder ? (
                  <div className="py-12 text-center text-sm text-[#7d8da1]">
                    Selecciona un pedido de la izquierda para ver los repuestos, descargar tu comprobante o dejar tu valoración.
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                      <div>
                        <span className="font-mono-num text-xs font-medium text-[#5fb0ff]">
                          Pedido #{selectedOrder.id}
                        </span>
                        <h2 className="text-lg font-semibold text-[#f2f6fb] mt-0.5">
                          {getDisplayDocumentType(selectedOrder.documentType)} ·{" "}
                          {selectedOrder.status}
                        </h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-xs text-[#7d8da1]">
                          {formatDate(selectedOrder.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDownloadOrderPdf(selectedOrder)}
                          className="btn-primary h-8 px-3 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <IconDownload size={13} />
                          Descargar PDF
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0a121d] border border-[#2a384a] rounded-xl p-4 text-xs">
                      <div className="space-y-1">
                        <span className="text-[#7d8da1]">Titular y contacto</span>
                        <p className="text-sm font-medium text-[#f2f6fb]">
                          {selectedOrder.fullName}
                        </p>
                        <p className="font-mono-num text-[#a9b8ca]">
                          {selectedOrder.phone}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[#7d8da1]">Entrega y dirección</span>
                        <p className="text-sm font-medium text-[#f2f6fb]">
                          {selectedOrder.deliveryMethod === "pickup"
                            ? "Retiro en tienda Comas"
                            : "Entrega a domicilio"}
                        </p>
                        <p className="text-[#a9b8ca]">
                          {selectedOrder.deliveryAddress ||
                            "Av. 22 de Agosto 1012, Comas"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-[#f2f6fb]">
                        Repuestos incluidos
                      </h3>
                      {(selectedOrder.items || []).map((item) => {
                        const prodId = item.product?.id || item.id;
                        const prodName =
                          item.product?.name || `Repuesto #${prodId}`;
                        const isReviewing = reviewingItemId === item.id;
                        const alreadyReviewed = reviewedItemIds[item.id];

                        return (
                          <div
                            key={item.id}
                            className="bg-[#0a121d] border border-[#2a384a] rounded-xl p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-semibold text-[#f2f6fb]">
                                  {prodName}
                                </p>
                                <p className="font-mono-num text-xs text-[#7d8da1] mt-0.5">
                                  {item.quantity} ×{" "}
                                  {formatCurrency(item.unitPrice)}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-mono-num text-sm font-semibold text-[#f2f6fb]">
                                  {formatCurrency(item.subtotal)}
                                </p>
                                {!alreadyReviewed ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewingItemId(
                                        isReviewing ? null : item.id,
                                      )
                                    }
                                    className="text-xs font-medium text-[#5fb0ff] hover:underline mt-1 cursor-pointer"
                                  >
                                    {isReviewing
                                      ? "Cancelar"
                                      : "Valorar repuesto"}
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4cc38a] mt-1">
                                    <IconCheck size={12} />
                                    Valoración enviada
                                  </span>
                                )}
                              </div>
                            </div>

                            {isReviewing && (
                              <div className="bg-[#0e1621] border border-[#2a384a] rounded-lg p-3.5 space-y-3">
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => setRatingValue(star)}
                                      className="p-0.5 cursor-pointer"
                                    >
                                      <IconStar
                                        size={16}
                                        filled={star <= ratingValue}
                                        className={
                                          star <= ratingValue
                                            ? "text-[#eab308]"
                                            : "text-[#2a384a]"
                                        }
                                      />
                                    </button>
                                  ))}
                                </div>
                                <textarea
                                  rows={2}
                                  value={commentText}
                                  onChange={(e) =>
                                    setCommentText(e.target.value)
                                  }
                                  placeholder="Describe calidad y compatibilidad"
                                  className="w-full rounded-lg bg-[#0a121d] border border-[#2a384a] p-2 text-xs text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                                />
                                <button
                                  type="button"
                                  disabled={
                                    submittingReview || !commentText.trim()
                                  }
                                  onClick={() =>
                                    void handleSendProductReview(
                                      item.id,
                                      prodId,
                                      prodName,
                                    )
                                  }
                                  className="btn-primary h-8 px-4 text-xs disabled:opacity-50 cursor-pointer"
                                >
                                  {submittingReview
                                    ? "Publicando..."
                                    : "Publicar opinión"}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="border-t border-white/[0.08] pt-4 space-y-1.5 text-sm">
                      <div className="flex justify-between text-[#a9b8ca]">
                        <span>Subtotal</span>
                        <span className="font-mono-num">
                          {formatCurrency(selectedOrder.subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#a9b8ca]">
                        <span>Envío</span>
                        <span className="font-mono-num">
                          {selectedOrder.shippingCost === 0
                            ? "Gratis"
                            : formatCurrency(selectedOrder.shippingCost)}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#f2f6fb] pt-2 border-t border-white/[0.06]">
                        <span>Total pagado</span>
                        <span className="font-mono-num text-base text-[#5fb0ff]">
                          {formatCurrency(selectedOrder.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default MyOrders;
