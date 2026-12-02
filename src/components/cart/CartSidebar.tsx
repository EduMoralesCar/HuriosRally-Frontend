import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { API_BASE_URL } from "../../config/api";
import { IconArrowRight, IconShoppingCart, IconX } from "../ui/Icons";

const CartSidebar: React.FC = () => {
  const { isOpen, items, totalItems, totalPrice, toggleCart } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      toggleCart();
    }, 5000);
    return () => clearTimeout(timer);
  }, [isOpen, toggleCart]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed top-20 right-3 sm:right-5 w-80 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden animate-scaleIn"
      role="region"
      aria-label="Resumen rápido del carrito"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-[#F3F9FF]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#15803D]" />
          <span className="text-xs font-semibold text-slate-800">
            Agregado al carrito
          </span>
        </div>
        <button
          type="button"
          onClick={toggleCart}
          className="w-7 h-7 rounded-lg hover:bg-slate-200/70 text-slate-600 flex items-center justify-center transition-colors duration-150 cursor-pointer"
          aria-label="Cerrar panel del carrito"
        >
          <IconX size={15} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="p-6 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#E3E8F6] text-slate-500 flex items-center justify-center mx-auto">
            <IconShoppingCart size={20} />
          </div>
          <p className="text-sm font-medium text-[#0C1424]">Tu carrito está vacío</p>
          <p className="text-xs text-slate-500">Agrega repuestos del catálogo para continuar</p>
          <button
            type="button"
            onClick={toggleCart}
            className="w-full h-9 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium cursor-pointer"
          >
            Continuar viendo
          </button>
        </div>
      ) : (
        <>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-3">
            {items.slice(-3).map((item) => {
              const imgUrl = item.imageUrl
                ? item.imageUrl.startsWith("http") ||
                  item.imageUrl.startsWith("/assets") ||
                  item.imageUrl.startsWith("blob:")
                  ? item.imageUrl
                  : `${API_BASE_URL}${item.imageUrl}`
                : "/assets/imgs/placeholder.svg";

              return (
                <div key={item.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="w-12 h-12 rounded-lg bg-[#F3F9FF] border border-slate-200/80 overflow-hidden shrink-0">
                    <img
                      src={imgUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#0C1424] line-clamp-2">
                      {item.name}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-mono-num text-[11px] text-slate-500">
                        {item.quantity} ud.
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-[#27557a]">
                        S/ {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-200 bg-[#F3F9FF] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Subtotal ({totalItems} {totalItems === 1 ? "producto" : "productos"})
              </span>
              <span className="font-mono-num text-sm font-semibold text-[#0C1424]">
                S/ {Number(totalPrice).toFixed(2)}
              </span>
            </div>

            <Link
              to="/cart"
              onClick={toggleCart}
              className="w-full h-10 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              Ir al carrito
              <IconArrowRight size={14} />
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default CartSidebar;
