import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { useCart } from "../context/CartContext";
import { API_BASE_URL } from "../config/api";
import { getToken } from "../utils/token";
import {
  IconArrowRight,
  IconCheck,
  IconLock,
  IconShoppingCart,
  IconTrash,
  IconTruck,
  IconX,
} from "../components/ui/Icons";

export function Cart() {
  const navigate = useNavigate();
  const { items, totalItems, totalPrice, updateQuantity, removeFromCart, clearCart } =
    useCart();
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleProceedToCheckout = () => {
    const token = getToken();
    if (!token) {
      setShowLoginModal(true);
    } else {
      navigate("/checkout");
    }
  };

  const progressPct = Math.min((totalPrice / 200) * 100, 100);
  const freeShipping = totalPrice >= 200;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-slate-200/80 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                Carrito de compras
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Revisa tus repuestos antes de confirmar datos de comprobante y entrega
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-[#DC2626] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Vaciar carrito
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#EEF1F5] text-slate-500 flex items-center justify-center mx-auto">
                <IconShoppingCart size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-slate-900">
                  No tienes repuestos en tu carrito
                </h2>
                <p className="text-sm text-slate-600">
                  Explora el catálogo por sistema del vehículo y agrega lo que necesites.
                </p>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150"
              >
                Ver catálogo
                <IconArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Lista de ítems */}
              <div className="lg:col-span-8 space-y-4">
                {items.map((item) => {
                  const imgUrl = item.imageUrl
                    ? item.imageUrl.startsWith("http") ||
                      item.imageUrl.startsWith("/assets") ||
                      item.imageUrl.startsWith("blob:")
                      ? item.imageUrl
                      : `${API_BASE_URL}${item.imageUrl}`
                    : "/assets/imgs/placeholder.svg";

                  const reachedMax =
                    item.stock !== undefined && item.quantity >= item.stock;

                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                    >
                      <div className="w-full sm:w-28 h-28 rounded-lg bg-[#F6F7F9] border border-slate-200/80 overflow-hidden shrink-0">
                        <img
                          src={imgUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-slate-900 truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                              {item.description || "Repuesto disponible en almacén Hurios Rally"}
                            </p>
                            {item.stock !== undefined && (
                              <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] text-slate-600 mt-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                                Stock disponible: {item.stock} uds.
                              </span>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono-num text-base font-semibold text-[#1E4068]">
                              S/ {(item.price * item.quantity).toFixed(2)}
                            </p>
                            <p className="font-mono-num text-xs text-slate-500">
                              S/ {Number(item.price).toFixed(2)} c/u
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                          <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Disminuir cantidad"
                            >
                              -
                            </button>
                            <span className="w-10 text-center font-mono-num text-xs font-medium text-slate-900 border-x border-slate-300 h-9 flex items-center justify-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              disabled={reachedMax}
                              className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-[#F6F7F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Aumentar cantidad"
                              title={
                                reachedMax
                                  ? `Stock máximo: ${item.stock}`
                                  : undefined
                              }
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                          >
                            <IconTrash size={14} />
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Resumen lateral */}
              <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Resumen del pedido
                  </h2>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">
                      Subtotal ({totalItems}{" "}
                      {totalItems === 1 ? "repuesto" : "repuestos"})
                    </span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      S/ {Number(totalPrice).toFixed(2)}
                    </span>
                  </div>

                  {/* Envío gratis */}
                  <div className="bg-[#F6F7F9] border border-slate-200/80 rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 inline-flex items-center gap-1.5">
                        <IconTruck size={14} className="text-[#1E4068]" />
                        Envío Lima Norte
                      </span>
                      <span
                        className={`font-mono-num font-medium ${
                          freeShipping ? "text-[#15803D]" : "text-slate-600"
                        }`}
                      >
                        {freeShipping ? "Gratis" : "S/ 10.00"}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          freeShipping ? "bg-[#15803D]" : "bg-[#1E4068]"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600">
                      {freeShipping ? (
                        <span className="text-[#15803D] font-medium inline-flex items-center gap-1">
                          <IconCheck size={13} />
                          Tu compra califica para envío gratis en domicilio
                        </span>
                      ) : (
                        <>
                          Agrega{" "}
                          <span className="font-mono-num font-medium text-slate-900">
                            S/ {(200 - totalPrice).toFixed(2)}
                          </span>{" "}
                          más para envío gratuito desde S/ 200.00
                        </>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    className="w-full h-11 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer active:scale-[0.98]"
                  >
                    Continuar al checkout
                    <IconArrowRight size={16} />
                  </button>

                  <Link
                    to="/products"
                    className="w-full h-9 rounded-lg bg-[#EEF1F5] hover:bg-slate-200/80 text-slate-800 text-xs font-medium inline-flex items-center justify-center transition-colors duration-150"
                  >
                    Seguir agregando repuestos
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {showLoginModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 animate-fadeIn"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowLoginModal(false)}
          >
            <div
              className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#EDF3FA] text-[#1E4068] flex items-center justify-center shrink-0">
                    <IconLock size={17} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Inicia sesión para finalizar
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-[#EEF1F5] text-slate-500 flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar"
                >
                  <IconX size={16} />
                </button>
              </div>

              <p className="text-sm text-slate-600">
                Tu carrito se conservará guardado. Inicia sesión para emitir tu Boleta o Factura y
                seguir el despacho de tu pedido.
              </p>

              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  state={{ from: "/cart" }}
                  className="w-full h-10 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium inline-flex items-center justify-center transition-colors duration-150"
                >
                  Iniciar sesión
                </Link>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-full h-9 rounded-lg text-xs font-medium text-slate-600 hover:bg-[#F6F7F9] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <Footer />
    </div>
  );
}

export default Cart;
