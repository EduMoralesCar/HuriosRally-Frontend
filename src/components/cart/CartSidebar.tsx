import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { resolveProductImage } from "../../utils/productImages";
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
      className="fixed top-20 right-3 sm:right-5 w-80 max-w-[calc(100vw-1.5rem)] bg-[#0e1621] border border-[#2a384a] rounded-xl shadow-2xl z-50 overflow-hidden animate-scaleIn text-[#f2f6fb]"
      role="region"
      aria-label="Resumen rápido del carrito"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-[#131e2c]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
          <span className="text-xs font-semibold text-[#f2f6fb]">
            Agregado al carrito
          </span>
        </div>
        <button
          type="button"
          onClick={toggleCart}
          className="w-7 h-7 rounded-lg hover:bg-white/10 text-[#a9b8ca] flex items-center justify-center transition-colors duration-150 cursor-pointer"
          aria-label="Cerrar panel del carrito"
        >
          <IconX size={15} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="p-6 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#131e2c] border border-[#2a384a] text-[#5fb0ff] flex items-center justify-center mx-auto">
            <IconShoppingCart size={20} />
          </div>
          <p className="text-sm font-medium text-[#f2f6fb]">Tu carrito está vacío</p>
          <p className="text-xs text-[#a9b8ca]">
            Agrega repuestos del catálogo para continuar
          </p>
          <button
            type="button"
            onClick={toggleCart}
            className="w-full h-9 btn-primary text-xs cursor-pointer"
          >
            Continuar viendo
          </button>
        </div>
      ) : (
        <>
          <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] p-3">
            {items.slice(-3).map((item) => {
              const imgUrl = resolveProductImage(item);

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="w-12 h-12 rounded-lg bg-[#0c1420] border border-[#2a384a] overflow-hidden shrink-0">
                    <img
                      src={imgUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#f2f6fb] line-clamp-2">
                      {item.name}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-mono-num text-[11px] text-[#7d8da1]">
                        {item.quantity} ud.
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-[#5fb0ff]">
                        S/ {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 border-t border-white/[0.08] bg-[#131e2c] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a9b8ca]">
                Subtotal ({totalItems}{" "}
                {totalItems === 1 ? "producto" : "productos"})
              </span>
              <span className="font-mono-num text-sm font-semibold text-[#f2f6fb]">
                S/ {Number(totalPrice).toFixed(2)}
              </span>
            </div>

            <Link
              to="/cart"
              onClick={toggleCart}
              className="w-full h-10 btn-primary text-xs inline-flex items-center justify-center gap-1.5"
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
