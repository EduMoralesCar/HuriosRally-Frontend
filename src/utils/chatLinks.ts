/** Enlaces de carrito del bot que aún no terminan en compra, para atribuir la venta. */
const KEY = "huriosRally_compra_desde_chat";
const VIGENCIA_MS = 7 * 24 * 60 * 60 * 1000;

export interface ChatLink {
  ref: string;
  fecha: number;
  items: { productId: number; quantity: number }[];
}

export function leerChatLinks(): ChatLink[] {
  try {
    const lista = JSON.parse(localStorage.getItem(KEY) || "[]") as ChatLink[];
    return Array.isArray(lista) ? lista.filter((l) => Date.now() - l.fecha < VIGENCIA_MS) : [];
  } catch {
    return [];
  }
}

export function guardarChatLink(ref: string, items: ChatLink["items"]) {
  const otros = leerChatLinks().filter((l) => l.ref !== ref);
  localStorage.setItem(KEY, JSON.stringify([{ ref, items, fecha: Date.now() }, ...otros].slice(0, 10)));
}

/** Quita los enlaces cuyos productos ya se compraron. */
export function consumirChatLinks(comprados: number[]) {
  const pendientes = leerChatLinks().filter((l) => !l.items.some((i) => comprados.includes(i.productId)));
  localStorage.setItem(KEY, JSON.stringify(pendientes));
}
