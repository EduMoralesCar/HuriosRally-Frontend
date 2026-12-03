import React from "react";
import type { EnlaceCarrito, VentaChat } from "../../api/bot";
import HoverCard from "../ui/HoverCard";
import { soles } from "./intenciones";

/** Ventas atribuidas a los enlaces de carrito que envió el bot. */
const VentasBot: React.FC<{ enlaces: EnlaceCarrito[]; ventas: VentaChat[] }> = ({ enlaces, ventas }) => {
  const enviados = new Set(enlaces.map((e) => e.ref));
  const comprados = new Set(ventas.filter((v) => enviados.has(v.ref)).map((v) => v.ref));
  const pedidos = new Set(ventas.map((v) => v.saleId)).size;
  const monto = ventas.reduce((s, v) => s + v.amount, 0);
  const unidades = ventas.reduce((s, v) => s + v.units, 0);
  const conversion = enviados.size ? Math.round((comprados.size / enviados.size) * 100) : 0;

  const tarjetas = [
    { titulo: "Ventas del bot", valor: String(pedidos), detalle: `${unidades} unidades compradas`, color: "#16a34a" },
    { titulo: "Monto vendido", valor: soles(monto), detalle: "Solo productos del enlace, sin envío", color: "#16a34a" },
    { titulo: "Enlaces enviados", valor: String(enviados.size), detalle: `${soles(enlaces.reduce((s, e) => s + e.monto, 0))} ofrecidos`, color: "#245682" },
    { titulo: "Conversión", valor: `${conversion}%`, detalle: `${comprados.size} de ${enviados.size} enlaces terminaron en compra`, color: "#8b5cf6" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {tarjetas.map((t) => (
        <HoverCard key={t.titulo}>
          <div className="bg-white rounded-lg shadow-md p-4 border-l-4" style={{ borderLeftColor: t.color }}>
            <span className="text-xs font-bold text-gray-500 uppercase">{t.titulo}</span>
            <p className="text-2xl font-bold text-gray-900 mt-2">{t.valor}</p>
            <p className="text-xs text-gray-500 mt-0.5">{t.detalle}</p>
          </div>
        </HoverCard>
      ))}
    </div>
  );
};

export default VentasBot;
