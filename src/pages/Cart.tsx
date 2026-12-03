import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { useCart } from "../context/CartContext";
import { resolveProductImage } from "../utils/productImages";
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
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-white/[0.08] mb-6">
            <div>
              <h1 className="section-heading-bars text-2xl sm:text-3xl font-bold italic text-[#f2f6fb]">
                Carrito de compras
              </h1>
              <p className="text-sm text-[#a9b8ca] mt-1">
                Revisa tus repuestos antes de confirmar datos de comprobante y entrega
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-[#ff8a8a] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Vaciar carrito
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#131e2c] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center mx-auto">
                <IconShoppingCart size={22} />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#f2f6fb]">
                  No tienes repuestos en tu carrito
                </h2>
                <p className="text-sm text-[#a9b8ca]">
                  Explora el catálogo por sistema del vehículo y agrega lo que necesites.
                </p>
              </div>
              <Link
                to="/products"
                className="btn-primary inline-flex items-center justify-center gap-2 h-10 px-5 text-sm"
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
                  const imgUrl = resolveProductImage(item);
                  const reachedMax =
                    item.stock !== undefined && item.quantity >= item.stock;

                  return (
                    <div
                      key={item.id}
                      className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                    >
                      <div className="w-full sm:w-28 h-28 rounded-lg bg-[#0c1420] border border-white/[0.06] overflow-hidden shrink-0">
                        <img
                          src={imgUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-[#f2f6fb] truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#a9b8ca] line-clamp-2 mt-0.5">
                              {item.description ||
                                "Repuesto disponible en almacén Hurios Rally"}
                            </p>
                            {item.stock !== undefined && (
                              <span className="inline-block mt-1 font-mono-num text-[11px] text-[#7d8da1]">
                                Disponible: {item.stock} uds.
                              </span>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono-num text-base font-semibold text-[#f2f6fb]">
                              S/ {(item.price * item.quantity).toFixed(2)}
                            </p>
                            <p className="font-mono-num text-xs text-[#7d8da1]">
                              S/ {Number(item.price).toFixed(2)} c/u
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                          <div className="inline-flex items-center border border-[#2a384a] rounded-lg bg-[#0a121d]">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              className="w-9 h-9 flex items-center justify-center text-[#d5dfeb] hover:bg-[#131e2c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                              aria-label="Disminuir cantidad"
                            >
                              -
                            </button>
                            <span className="w-10 text-center font-mono-num text-xs font-medium text-[#f2f6fb] border-x border-[#2a384a] h-9 flex items-center justify-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              disabled={reachedMax}
                              className="w-9 h-9 flex items-center justify-center text-[#d5dfeb] hover:bg-[#131e2c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff8a8a] hover:underline cursor-pointer"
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
              <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
                <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[#f2f6fb]">
                    Resumen del pedido
                  </h2>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#a9b8ca]">
                      Subtotal ({totalItems}{" "}
                      {totalItems === 1 ? "repuesto" : "repuestos"})
                    </span>
                    <span className="font-mono-num font-semibold text-[#f2f6fb]">
                      S/ {Number(totalPrice).toFixed(2)}
                    </span>
                  </div>

                  {/* Envío gratis */}
                  <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#d5dfeb] inline-flex items-center gap-1.5">
                        <IconTruck size={14} className="text-[#5fb0ff]" />
                        Envío Lima Norte
                      </span>
                      <span
                        className={`font-mono-num font-medium ${
                          freeShipping ? "text-[#4cc38a]" : "text-[#a9b8ca]"
                        }`}
                      >
                        {freeShipping ? "Gratis" : "S/ 10.00"}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#131e2c] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          freeShipping ? "bg-[#4cc38a]" : "bg-[#0a7cff]"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#a9b8ca]">
                      {freeShipping ? (
                        <span className="text-[#4cc38a] font-medium inline-flex items-center gap-1">
                          <IconCheck size={13} />
                          Tu compra califica para envío gratis en domicilio
                        </span>
                      ) : (
                        <>
                          Agrega{" "}
                          <span className="font-mono-num font-medium text-[#f2f6fb]">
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
                    className="w-full h-11 btn-primary text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Continuar al checkout
                    <IconArrowRight size={16} />
                  </button>

                  <Link
                    to="/products"
                    className="w-full h-9 btn-outline-dark text-xs font-medium inline-flex items-center justify-center"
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
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-fadeIn"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowLoginModal(false)}
          >
            <div
              className="bg-[#0e1621] border border-[#2a384a] text-[#f2f6fb] rounded-xl max-w-md w-full p-6 space-y-5 animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#0a121d] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center shrink-0">
                    <IconLock size={17} />
                  </div>
                  <h3 className="text-base font-semibold text-[#f2f6fb]">
                    Inicia sesión para finalizar
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-[#131e2c] text-[#a9b8ca] flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar"
                >
                  <IconX size={16} />
                </button>
              </div>

              <p className="text-sm text-[#a9b8ca]">
                Tu carrito se conservará guardado. Inicia sesión para emitir tu Boleta o Factura y
                seguir el despacho de tu pedido.
              </p>

              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  state={{ from: "/cart" }}
                  className="w-full h-10 btn-primary text-sm inline-flex items-center justify-center"
                >
                  Iniciar sesión
                </Link>
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-full h-9 rounded-lg text-xs font-medium text-[#a9b8ca] hover:bg-[#131e2c] cursor-pointer"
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
