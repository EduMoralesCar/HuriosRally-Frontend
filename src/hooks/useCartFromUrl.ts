import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { useCart } from "../context/CartContext";
import { guardarChatLink } from "../utils/chatLinks";

const REFS_KEY = "huriosRally_carrito_enlaces";
const MAX_LINEAS = 20;

/** "270:2,271:1" -> pares id/cantidad. La URL nunca lleva precios. */
function leerItems(valor: string) {
  return valor
    .split(",")
    .slice(0, MAX_LINEAS)
    .map((par) => par.match(/^(\d{1,9}):(\d{1,4})$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => ({ id: Number(m[1]), cantidad: Number(m[2]) }))
    .filter((item) => item.cantidad > 0);
}

function leerRefs(): string[] {
  try {
    const refs = JSON.parse(localStorage.getItem(REFS_KEY) || "[]");
    return Array.isArray(refs) ? refs : [];
  } catch {
    return [];
  }
}

/** Suma al carrito los productos de un enlace /cart?items=id:cantidad (por ejemplo, desde WhatsApp). */
export function useCartFromUrl(): string | null {
  const [params, setParams] = useSearchParams();
  const { addItems } = useCart();
  const [aviso, setAviso] = useState<string | null>(null);
  const procesado = useRef<string | null>(null);

  useEffect(() => {
    const valor = params.get("items");
    if (!valor) return;
    const ref = params.get("ref") || valor;
    if (procesado.current === ref) return;
    procesado.current = ref;

    const limpiarUrl = () => setParams({}, { replace: true });

    if (leerRefs().includes(ref)) {
      setAviso("Este enlace ya se había agregado a tu carrito.");
      limpiarUrl();
      return;
    }

    setAviso("Agregando los productos de tu enlace...");
    getAllProducts()
      .then((productos) => {
        const pedidos = leerItems(valor);
        const nuevos = pedidos.flatMap(({ id, cantidad }) => {
          const p = productos.find((x) => x.id === id);
          if (!p || (p.stock ?? 0) <= 0) return [];
          return [{ ...p, quantity: Math.min(cantidad, p.stock ?? cantidad) }];
        });
        if (nuevos.length) {
          addItems(nuevos);
          if (params.get("ref")) {
            guardarChatLink(ref, nuevos.map((p) => ({ productId: p.id, quantity: p.quantity })));
          }
          localStorage.setItem(REFS_KEY, JSON.stringify([ref, ...leerRefs()].slice(0, 30)));
        }
        setAviso(
          nuevos.length === pedidos.length && nuevos.length > 0
            ? "Agregamos los productos de tu enlace. Revisa las cantidades antes de pagar."
            : "Algunos productos del enlace ya no están disponibles. Revisa tu carrito.",
        );
        limpiarUrl();
      })
      .catch(() => {
        setAviso("No pudimos cargar los productos del enlace. Recarga la página para intentarlo de nuevo.");
      });
  }, [params, setParams, addItems]);

  return aviso;
}
