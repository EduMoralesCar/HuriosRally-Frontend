import React, { useEffect, useRef, useState } from "react";
import type { AnalisisMensaje, ChatBot, EnlaceCarrito, VentaChat } from "../../api/bot";
import type { TipoIntencion } from "../../api/ml";
import { CLASES_MODELO, COLOR_INTENCION, soles } from "./intenciones";

export const CHAT_DEMO = "demo";

const nombreDe = (c: ChatBot) => c.nombre || "Cliente de WhatsApp";
const telefonoDe = (c: ChatBot) =>
  c.id === CHAT_DEMO ? "Pruebas desde este panel" : c.telefono ? `+${c.telefono}` : "Número no disponible";
const fechaHora = (ms: number) =>
  new Date(ms).toLocaleString("es-PE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const pct = (n = 0) => `${(n * 100).toFixed(1)}%`;

const Etiqueta: React.FC<{ intencion: TipoIntencion; extra?: string }> = ({ intencion, extra }) => {
  const info = COLOR_INTENCION[intencion];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={{ backgroundColor: info.bg, color: info.text, border: `1px solid ${info.border}` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: info.dot }} />
      {info.label}
      {extra ? ` · ${extra}` : ""}
    </span>
  );
};

const SIN_MODELO: Record<string, string> = {
  OPCION: "Opción del menú o cantidad: no pasa por el modelo",
  IMAGEN: "Imagen: el modelo solo analiza texto",
  ERROR: "El clasificador no estaba disponible",
};

/** Etiqueta de un mensaje del cliente: qué recibió el modelo y qué devolvió. */
const Analisis: React.FC<{ a: AnalisisMensaje }> = ({ a }) => {
  if (!a.intencion) {
    return <p className="mt-2 text-[11px] text-gray-500 italic">{SIN_MODELO[a.via]}</p>;
  }
  const conProbabilidades = Object.keys(a.probabilidades || {}).length > 0;
  return (
    <div className="mt-2 pt-2 border-t border-gray-200 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Etiqueta intencion={a.intencion} extra={pct(a.confianza)} />
        <span className="text-[11px] font-semibold text-gray-500">
          {a.via === "FILTRO" ? "Filtro previo (similitud)" : "Modelo ML"}
        </span>
        {a.requiere_humano && <span className="text-[11px] font-semibold text-red-600">Requiere asesor</span>}
        {a.fuera_horario && <span className="text-[11px] font-semibold text-amber-700">Horario nocturno</span>}
      </div>
      {a.texto_modelo && (
        <p className="text-[11px] text-gray-700">
          <strong>{a.via === "FILTRO" ? "Texto que analizó el filtro:" : "Texto que recibió el modelo:"}</strong>{" "}
          <code className="bg-white border border-gray-200 rounded px-1 break-words">{a.texto_modelo}</code>
        </p>
      )}
      {conProbabilidades && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          {CLASES_MODELO.map((clase) => {
            const prob = a.probabilidades?.[clase] || 0;
            return (
              <div key={clase}>
                <div className="flex justify-between text-[11px] text-gray-600">
                  <span>{COLOR_INTENCION[clase].label}</span>
                  <span className="font-semibold">{pct(prob)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div className="h-full" style={{ width: `${prob * 100}%`, backgroundColor: COLOR_INTENCION[clase].bar }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <details className="text-[11px] text-gray-600">
        <summary className="cursor-pointer font-semibold text-[#245682]">Más datos</summary>
        <ul className="mt-1 space-y-0.5">
          {a.modelo && <li>Modelo: {a.modelo}</li>}
          {a.version && <li>Versión: {a.version}</li>}
          {typeof a.umbral === "number" && <li>Umbral de derivación: {pct(a.umbral)}</li>}
          {a.modo && <li>Modo: {a.modo}</li>}
          {!!a.productos?.length && <li>Repuestos encontrados: {a.productos.join(" · ")}</li>}
        </ul>
      </details>
    </div>
  );
};

interface Props {
  chats: ChatBot[];
  enlaces: EnlaceCarrito[];
  ventas: VentaChat[];
  ahoraServidor: number;
  seleccionadoId: string | null;
  filtro: "TODAS" | TipoIntencion;
  aviso: string | null;
  ocupado: boolean;
  onSeleccionar: (id: string) => void;
  onVerTodas: () => void;
  onCambiar: (id: string, cambio: { accion?: "pausar" | "reactivar"; reactivacion?: "AUTO" | "MANUAL" }) => void;
}

const BandejaChats: React.FC<Props> = ({
  chats, enlaces, ventas, ahoraServidor, seleccionadoId, filtro, aviso, ocupado,
  onSeleccionar, onVerTodas, onCambiar,
}) => {
  const visibles =
    filtro === "TODAS" ? chats : chats.filter((c) => c.mensajes.some((m) => m.analisis?.intencion === filtro));
  const chat = visibles.find((c) => c.id === seleccionadoId) || visibles[0] || null;
  const conversacion = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const caja = conversacion.current;
    if (caja) caja.scrollTop = caja.scrollHeight;
  }, [chat?.id, chat?.mensajes.length]);

  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 5000);
    return () => window.clearInterval(t);
  }, []);

  const minutos = chat?.pausadoHasta ? Math.max(1, Math.ceil((chat.pausadoHasta - ahoraServidor) / 60000)) : null;
  const motivo = {
    CLIENTE: "el cliente pidió un asesor",
    ASESOR: "respondiste desde WhatsApp",
    PANEL: "la pausaste desde el panel",
  };
  const enlacesDelChat = chat ? enlaces.filter((e) => e.chatId === chat.id) : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-lg shadow-md flex flex-col overflow-hidden">
        <div className="p-4 bg-[var(--Primary_5)] text-white flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold">Conversaciones de Clientes ({visibles.length})</h2>
            <p className="text-xs text-blue-100">Un chat por cliente</p>
          </div>
          {filtro !== "TODAS" && (
            <button type="button" onClick={onVerTodas} className="text-xs bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded font-medium cursor-pointer">
              Ver todas
            </button>
          )}
        </div>

        <div className="divide-y divide-gray-100 max-h-[640px] overflow-y-auto">
          {!visibles.length && (
            <p className="p-6 text-xs text-gray-500 text-center">
              {aviso ||
                (filtro !== "TODAS" && chats.length ? (
                  <>
                    Ninguna conversación tiene mensajes de «{COLOR_INTENCION[filtro].label}».{" "}
                    <button type="button" onClick={onVerTodas} className="font-bold text-[#245682] underline cursor-pointer">
                      Ver las {chats.length} conversaciones
                    </button>
                  </>
                ) : (
                  "Todavía no hay conversaciones. Aparecerán cuando un cliente escriba al WhatsApp."
                ))}
            </p>
          )}
          {visibles.map((c) => {
            const ultimo = c.mensajes[c.mensajes.length - 1];
            const etiquetado = [...c.mensajes].reverse().find((m) => m.analisis?.intencion)?.analisis;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSeleccionar(c.id)}
                className={`w-full text-left p-4 transition flex flex-col gap-1.5 cursor-pointer ${
                  chat?.id === c.id ? "bg-blue-50/80 border-l-4 border-[#245682]" : "hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-gray-900 truncate">{nombreDe(c)}</span>
                  <span className="text-[11px] text-gray-500 shrink-0">{fechaHora(c.actualizado)}</span>
                </div>
                <span className="text-[11px] text-gray-500">{telefonoDe(c)}</span>
                <p className="text-xs text-gray-700 line-clamp-1">{ultimo?.texto}</p>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {etiquetado?.intencion ? <Etiqueta intencion={etiquetado.intencion} extra={pct(etiquetado.confianza)} /> : <span />}
                  {c.pausado && (
                    <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                      Bot en pausa
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-7 bg-white rounded-lg shadow-md p-6 flex flex-col">
        {!chat ? (
          <p className="text-sm text-gray-500 m-auto">Selecciona una conversación para ver el detalle.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-200">
              <div>
                <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Detalle de la conversación</span>
                <p className="text-base font-bold text-gray-900 mt-1">{nombreDe(chat)}</p>
                <p className="text-xs text-gray-600">{telefonoDe(chat)}</p>
              </div>
              {chat.id !== CHAT_DEMO && (
                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => onCambiar(chat.id, { accion: chat.pausado ? "reactivar" : "pausar" })}
                    className={`px-4 py-2 rounded-md text-xs font-bold text-white transition cursor-pointer disabled:opacity-60 ${
                      chat.pausado ? "bg-green-600 hover:bg-green-700" : "bg-amber-600 hover:bg-amber-700"
                    }`}
                  >
                    {chat.pausado ? "Reactivar bot" : "Pausar bot (atender yo)"}
                  </button>
                  <label className="text-[11px] text-gray-600 flex items-center gap-1.5">
                    Reactivación:
                    <select
                      value={chat.reactivacion}
                      disabled={ocupado}
                      onChange={(e) => onCambiar(chat.id, { reactivacion: e.target.value as "AUTO" | "MANUAL" })}
                      className="border border-gray-300 rounded px-1.5 py-1 text-[11px] bg-white"
                    >
                      <option value="AUTO">Automática a los 10 min</option>
                      <option value="MANUAL">Solo manual</option>
                    </select>
                  </label>
                </div>
              )}
            </div>

            {chat.pausado && (
              <p className="mt-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Bot en pausa porque {motivo[chat.origenPausa || "PANEL"]}.{" "}
                {minutos ? `Se reactiva solo en ${minutos} min.` : "Seguirá en pausa hasta que lo reactives."}
              </p>
            )}

            <div ref={conversacion} className="mt-4 flex-1 max-h-[560px] overflow-y-auto space-y-3 pr-1">
              {chat.mensajes.map((m) => (
                <div key={m.id} className={`flex ${m.emisor === "CLIENTE" ? "justify-start" : "justify-end"}`}>
                  <div
                    className={`max-w-[88%] rounded-lg p-3 border ${
                      m.emisor === "CLIENTE"
                        ? "bg-gray-50 border-gray-200"
                        : m.emisor === "BOT"
                          ? "bg-green-50/70 border-green-200"
                          : "bg-blue-50 border-blue-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <span className="text-[11px] font-bold text-gray-600">
                        {m.emisor === "CLIENTE" ? "Cliente" : m.emisor === "BOT" ? "Bot" : "Tú (asesor)"}
                      </span>
                      <span className="text-[11px] text-gray-400">{fechaHora(m.fecha)}</span>
                    </div>
                    <p className="text-xs text-gray-900 whitespace-pre-line break-words leading-relaxed">{m.texto}</p>
                    {m.analisis && <Analisis a={m.analisis} />}
                  </div>
                </div>
              ))}
            </div>

            {enlacesDelChat.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-200">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Enlaces de compra enviados</h3>
                <ul className="space-y-1.5">
                  {enlacesDelChat.map((e) => {
                    const compras = ventas.filter((v) => v.ref === e.ref);
                    return (
                      <li key={e.ref} className="flex items-center justify-between gap-3 text-xs border border-gray-200 rounded-lg p-2.5">
                        <span className="text-gray-700">
                          {fechaHora(e.fecha)} · {e.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")} · {soles(e.monto)}
                        </span>
                        <span className={`font-bold whitespace-nowrap ${compras.length ? "text-green-700" : "text-gray-500"}`}>
                          {compras.length ? `Comprado ${soles(compras.reduce((s, v) => s + v.amount, 0))}` : "Sin compra"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BandejaChats;
