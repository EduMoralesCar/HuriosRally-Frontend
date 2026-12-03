import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import {
  MODELOS_COMPARADOS,
  clasificarConsultaML,
  obtenerEstadoWhatsApp,
  generarQRWhatsApp,
  solicitarCodigoVinculacion,
  desvincularWhatsApp,
  type PrediccionMLResponse,
  type TipoIntencion,
  type WhatsAppBotStatus,
} from "../api/ml";
import {
  ErrorAcceso,
  cambiarChatBot,
  guardarHorarioBot,
  obtenerPanelBot,
  obtenerVentasBot,
  type ChatBot,
  type HorarioBot as Horario,
  type PanelBot,
  type VentaChat,
} from "../api/bot";
import BandejaChats, { CHAT_DEMO } from "../components/ml/BandejaChats";
import HorarioBot from "../components/ml/HorarioBot";
import VentasBot from "../components/ml/VentasBot";
import { COLOR_INTENCION } from "../components/ml/intenciones";
import HoverCard from "../components/ui/HoverCard";

/** Convierte una prueba hecha en la demo en mensajes etiquetados, como los de un chat real. */
function mensajesDeDemo(r: PrediccionMLResponse): ChatBot["mensajes"] {
  const fecha = Date.now();
  return [
    {
      id: `${r.id_conversacion}-c`,
      emisor: "CLIENTE",
      texto: r.texto_cliente,
      fecha,
      analisis: {
        via: r.modo_operacion === "FILTRO_PREVIO" ? "FILTRO" : "MODELO",
        intencion: r.intencion_predicha,
        confianza: r.confianza_modelo,
        probabilidades: r.probabilidades,
        texto_modelo: r.texto_normalizado,
        modelo: r.modelo_utilizado,
        version: r.version_modelo,
        modo: r.modo_operacion,
        umbral: r.umbral_aplicado,
        requiere_humano: r.requiere_derivacion_humana,
        fuera_horario: r.es_fuera_horario,
        productos: (r.productos_sugeridos_supabase || []).map((p) => `${p.nombre} — S/ ${Number(p.precio_soles).toFixed(2)}`),
      },
    },
    ...(r.respuesta_automatica_bot
      ? [{ id: `${r.id_conversacion}-b`, emisor: "BOT" as const, texto: r.respuesta_automatica_bot, fecha, analisis: null }]
      : []),
  ];
}

export const ClasificadorML: React.FC = () => {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<PanelBot | null>(null);
  const [ventas, setVentas] = useState<VentaChat[]>([]);
  const [avisoPanel, setAvisoPanel] = useState<string | null>(null);
  const [sinAcceso, setSinAcceso] = useState(false);
  const [ocupadoChat, setOcupadoChat] = useState(false);
  const [demo, setDemo] = useState<ChatBot["mensajes"]>([]);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  const [filtroCategoria, setFiltroCategoria] = useState<
    "TODAS" | TipoIntencion
  >("TODAS");
  const [mostrarGraficasBI, setMostrarGraficasBI] = useState(true);
  const [mostrarModalWA, setMostrarModalWA] = useState(false);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  const [waStatus, setWaStatus] = useState<WhatsAppBotStatus>({
    status: "DISCONNECTED",
    qr_data_url: null,
    connected_phone: null,
    target_phone: "51937395986",
  });
  const [cargandoQR, setCargandoQR] = useState(false);
  const [codigoVinculacion, setCodigoVinculacion] = useState<string | null>(
    null,
  );
  const [telefonoVinculacion, setTelefonoVinculacion] =
    useState<string>("937395986");

  // Estados para la Demo Funcional End-to-End en Vivo (Paso 3 PROY)
  const [mostrarPanelDemo, setMostrarPanelDemo] = useState<boolean>(true);
  const [textoDemo, setTextoDemo] = useState<string>(
    "Buenas noches maestro, ¿tienes kit de pistón y cilindro completo para mi bajajita Torito 4T RE 205 y a cuánto sale para comprarlo ahorita?",
  );
  const [horaDemo, setHoraDemo] = useState<number>(21);
  const [umbralDemo, setUmbralDemo] = useState<number>(0.68);
  const [simularDegradacion, setSimularDegradacion] = useState<boolean>(false);
  const [ejecutandoDemo, setEjecutandoDemo] = useState<boolean>(false);
  const [errorValidacionDemo, setErrorValidacionDemo] = useState<string | null>(
    null,
  );
  const [avisoExitoDemo, setAvisoExitoDemo] = useState<string | null>(null);

  const handleEjecutarDemoEnVivo = async (
    textoCustom?: string,
    horaCustom?: number,
    forzarDegradacion?: boolean,
  ) => {
    setErrorValidacionDemo(null);
    setAvisoExitoDemo(null);
    setEjecutandoDemo(true);
    const txt = textoCustom !== undefined ? textoCustom : textoDemo;
    const hr = horaCustom !== undefined ? horaCustom : horaDemo;
    const deg =
      forzarDegradacion !== undefined ? forzarDegradacion : simularDegradacion;

    try {
      const resultado = await clasificarConsultaML(
        txt,
        hr,
        umbralDemo,
        deg,
      );
      setDemo((prev) => [...prev, ...mensajesDeDemo(resultado)]);
      setSeleccionadoId(CHAT_DEMO);
      setFiltroCategoria("TODAS");
      setAvisoExitoDemo(
        deg
          ? `Protocolo de Degradación Controlada verificado y registrado (${resultado.version_modelo || "v2.2.0"}).`
          : `Predicción ejecutada y persistida con éxito: ${resultado.intencion_predicha} (${(resultado.confianza_modelo * 100).toFixed(1)}%) · Versión ${resultado.version_modelo || "v2.2.0"}.`,
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Entrada inválida rechazada por el validador del sistema.";
      setErrorValidacionDemo(msg);
    } finally {
      setEjecutandoDemo(false);
    }
  };

  const mostrarError = (err: unknown) => {
    setSinAcceso(err instanceof ErrorAcceso);
    setAvisoPanel(err instanceof Error ? err.message : "No se pudo cargar el panel.");
  };

  const recargarBandeja = async (silencioso = false) => {
    if (!silencioso) setCargandoHistorial(true);
    try {
      setPanel(await obtenerPanelBot());
      setAvisoPanel(null);
      setSinAcceso(false);
      setVentas(await obtenerVentasBot());
    } catch (err) {
      mostrarError(err);
    }
    if (!silencioso) setCargandoHistorial(false);
  };

  const cambiarChat = async (id: string, cambio: Parameters<typeof cambiarChatBot>[1]) => {
    setOcupadoChat(true);
    try {
      setPanel(await cambiarChatBot(id, cambio));
    } catch (err) {
      mostrarError(err);
    }
    setOcupadoChat(false);
  };

  const guardarHorario = async (horario: Horario) => {
    setPanel(await guardarHorarioBot(horario));
  };

  const verificarWhatsApp = async () => {
    const st = await obtenerEstadoWhatsApp();
    setWaStatus(st);
  };

  useEffect(() => {
    recargarBandeja(false);
    verificarWhatsApp();

    const interval = setInterval(() => {
      recargarBandeja(true);
      verificarWhatsApp();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleAbrirVinculacion = async () => {
    setMostrarModalWA(true);
    setCodigoVinculacion(null);
    if (waStatus.status !== "CONNECTED" && !waStatus.qr_data_url) {
      setCargandoQR(true);
      const st = await generarQRWhatsApp();
      setWaStatus(st);
      setCargandoQR(false);
    }
  };

  const handleRefrescarQR = async () => {
    setCargandoQR(true);
    setCodigoVinculacion(null);
    const st = await generarQRWhatsApp();
    setWaStatus(st);
    setCargandoQR(false);
  };

  const handleGenerarCodigo8Digitos = async () => {
    setCargandoQR(true);
    const res = await solicitarCodigoVinculacion(telefonoVinculacion);
    if (res.pairing_code) {
      setCodigoVinculacion(res.pairing_code);
    }
    setCargandoQR(false);
  };

  const handleDesvincular = async () => {
    setCargandoQR(true);
    const st = await desvincularWhatsApp();
    setWaStatus(st);
    setCodigoVinculacion(null);
    setCargandoQR(false);
  };

  const chats: ChatBot[] = [
    ...(demo.length
      ? [{
          id: CHAT_DEMO, nombre: "Demo en vivo", telefono: null, pausado: false, origenPausa: null,
          reactivacion: "AUTO" as const, pausadoHasta: null, actualizado: demo[demo.length - 1].fecha, mensajes: demo,
        }]
      : []),
    ...(panel?.chats || []),
  ];
  // Cada mensaje de cliente que pasó por el filtro previo o por el modelo
  const historial = chats.flatMap((chat) =>
    chat.mensajes.flatMap((m) => (m.analisis?.intencion ? [{ ...m.analisis, intencion_predicha: m.analisis.intencion }] : [])),
  );
  const totalGeneral = Math.max(historial.length, 1);
  const totalCotizaciones = historial.filter(
    (h) => h.intencion_predicha === "COTIZACION",
  ).length;
  const totalTecnicas = historial.filter(
    (h) => h.intencion_predicha === "CONSULTA_TECNICA",
  ).length;
  const totalPedidos = historial.filter(
    (h) => h.intencion_predicha === "ESTADO_PEDIDO",
  ).length;
  const totalNoDeseado = historial.filter(
    (h) => h.intencion_predicha === "SPAM",
  ).length;

  const totalNocturnas = historial.filter((h) => h.fuera_horario).length;
  const pctNocturnas = Math.round((totalNocturnas / totalGeneral) * 100);
  const totalAutomaticas = historial.filter(
    (h) => !h.requiere_humano,
  ).length;
  const pctAutomaticas = Math.round((totalAutomaticas / totalGeneral) * 100);
  const delModelo = historial.filter((h) => h.via === "MODELO");
  const confianzaPromedio = (
    (delModelo.reduce((acc, h) => acc + (h.confianza || 0), 0) / Math.max(delModelo.length, 1)) *
    100
  ).toFixed(1);

  const datosBarrasCategorias: {
    key: TipoIntencion;
    label: string;
    count: number;
    pct: number;
    color: string;
  }[] = [
    {
      key: "COTIZACION",
      label: "Cotizaciones y Stock",
      count: totalCotizaciones,
      pct: Math.round((totalCotizaciones / totalGeneral) * 100),
      color: "#245682",
    },
    {
      key: "CONSULTA_TECNICA",
      label: "Consultas Técnicas",
      count: totalTecnicas,
      pct: Math.round((totalTecnicas / totalGeneral) * 100),
      color: "#10b981",
    },
    {
      key: "ESTADO_PEDIDO",
      label: "Estado de Pedido / Pagos",
      count: totalPedidos,
      pct: Math.round((totalPedidos / totalGeneral) * 100),
      color: "#f59e0b",
    },
    {
      key: "SPAM",
      label: "No Deseado (Filtrado)",
      count: totalNoDeseado,
      pct: Math.round((totalNoDeseado / totalGeneral) * 100),
      color: "#ef4444",
    },
  ];

  // Etiquetas internas del filtro previo, mostradas junto a las 4 intenciones del modelo
  for (const [key, label, color] of [
    ["SALUDO", "Saludos (filtro previo)", "#0ea5e9"],
    ["ASESOR", "Piden asesor (filtro previo)", "#8b5cf6"],
  ] as const) {
    const count = historial.filter((h) => h.intencion_predicha === key).length;
    datosBarrasCategorias.push({
      key,
      label,
      count,
      pct: Math.round((count / totalGeneral) * 100),
      color,
    });
  }

  const maxCountCat = Math.max(
    ...datosBarrasCategorias.map((d) => d.count),
    1,
  );

  const estaConectadoWA = waStatus.status === "CONNECTED";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--Primary_0)]">
      <Navbar />

      <main className="flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Cabecera al estilo clásico de Hurios Rally */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <button
                onClick={() => navigate("/admin-profile")}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer shrink-0"
              >
                Regresar
              </button>
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Clasificador de Consultas y Analítica WhatsApp
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      estaConectadoWA
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        estaConectadoWA
                          ? "bg-green-500 animate-pulse"
                          : "bg-amber-500"
                      }`}
                    />
                    {estaConectadoWA
                      ? `Bot Activo (+${waStatus.connected_phone || "sin número"})`
                      : "Bot Listo para Vincular"}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  Monitoreo en tiempo real de cotizaciones, consultas técnicas y
                  pedidos atendidos automáticamente por WhatsApp (+51 937 395
                  986).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => setMostrarPanelDemo(!mostrarPanelDemo)}
                className="px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 transition cursor-pointer"
              >
                {mostrarPanelDemo ? "Ocultar Demo en Vivo" : "Demo en Vivo PROY"}
              </button>
              <button
                onClick={handleAbrirVinculacion}
                className="px-4 py-2 rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700 transition cursor-pointer"
              >
                {estaConectadoWA
                  ? "WhatsApp Vinculado"
                  : "Vincular WhatsApp"}
              </button>
              <button
                onClick={() => setMostrarGraficasBI(!mostrarGraficasBI)}
                className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[var(--Primary_5)] hover:bg-[#1e4a6f] transition cursor-pointer"
              >
                {mostrarGraficasBI ? "Ocultar Gráficas" : "Ver Gráficas BI"}
              </button>
              <button
                onClick={() => recargarBandeja(false)}
                disabled={cargandoHistorial}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition cursor-pointer"
              >
                {cargandoHistorial ? "Actualizando..." : "Actualizar"}
              </button>
            </div>
          </div>
        </div>

        {/* PANEL DE DEMO FUNCIONAL END-TO-END EN VIVO (PASO 3 PROY - SEMANA 17) */}
        {mostrarPanelDemo && (
          <div className="bg-white rounded-lg shadow-md border-l-4 border-[#245682] p-5 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-3 border-b border-gray-200 mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Demo Funcional End-to-End en Vivo (Modelo Servido v2.2.0 · Hash ed958b18d0df)
                </h2>
                <p className="text-xs text-gray-600">
                  Prueba en vivo los 2 escenarios obligatorios de sustentación: (a) Registro nuevo con predicción y valor de venta en Soles, y (b) Manejo de entrada inválida o Degradación Controlada.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const msg =
                      "Buenas noches maestro, ¿tienes cilindro completo para mi bajajita Torito 4T RE 205 y a cuánto sale para comprarlo ahorita?";
                    setTextoDemo(msg);
                    setHoraDemo(21);
                    setSimularDegradacion(false);
                    handleEjecutarDemoEnVivo(msg, 21, false);
                  }}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                >
                  Escenario A: Consulta Nueva (Venta Nocturna)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTextoDemo("???");
                    handleEjecutarDemoEnVivo("???", 21, false);
                  }}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-red-50 text-red-800 border border-red-200 hover:bg-red-100 cursor-pointer"
                >
                  Escenario B1: Entrada Inválida ("???")
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg =
                      "Urgente necesito amortiguador delantero para Torito Bajaj RE 4T y confirmar mi pago Yape";
                    setTextoDemo(msg);
                    setSimularDegradacion(true);
                    handleEjecutarDemoEnVivo(msg, 22, true);
                  }}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  Escenario B2: Degradación Controlada (Fallback)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Mensaje entrante del cliente (WhatsApp / Web):
                </label>
                <input
                  type="text"
                  value={textoDemo}
                  onChange={(e) => setTextoDemo(e.target.value)}
                  placeholder="Escribe una consulta de repuesto, compatibilidad o pago Yape..."
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#245682]"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Hora (0 a 23 h):
                </label>
                <input
                  type="number"
                  value={horaDemo}
                  onChange={(e) => setHoraDemo(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Umbral confianza:
                </label>
                <input
                  type="number"
                  step="0.02"
                  min="0.50"
                  max="0.95"
                  value={umbralDemo}
                  onChange={(e) => setUmbralDemo(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md"
                />
              </div>
              <div className="lg:col-span-2">
                <button
                  type="button"
                  disabled={ejecutandoDemo}
                  onClick={() => handleEjecutarDemoEnVivo()}
                  className="w-full px-4 py-2 rounded-md text-xs font-bold text-white bg-[#245682] hover:bg-[#1e4a6f] transition cursor-pointer"
                >
                  {ejecutandoDemo ? "Procesando..." : "Clasificar y Persistir"}
                </button>
              </div>
            </div>

            {errorValidacionDemo && (
              <div className="mt-3 p-3 rounded-md bg-red-50 border border-red-300 text-xs text-red-800 font-semibold">
                Validación y Manejo de Error Activo: {errorValidacionDemo}
              </div>
            )}
            {avisoExitoDemo && (
              <div className="mt-3 p-3 rounded-md bg-green-50 border border-green-300 text-xs text-green-900 font-semibold">
                {avisoExitoDemo}
              </div>
            )}
          </div>
        )}

        {/* Panel desplegable de Vinculación de WhatsApp Real (+51 937 395 986) */}
        {mostrarModalWA && (
          <div className="bg-white rounded-lg shadow-md border-t-4 border-green-600 p-6 mb-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Conexión del Robot de WhatsApp (+51 937 395 986)
                </h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  El asistente responde preguntas, muestra precios y stock, arma
                  el carrito con un enlace para pagar en la web y deriva a un asesor.
                </p>
              </div>
              <button
                onClick={() => setMostrarModalWA(false)}
                className="shrink-0 whitespace-nowrap text-xs font-semibold text-gray-500 hover:text-gray-800 px-3 py-1 rounded border border-gray-300 cursor-pointer"
              >
                Cerrar ✕
              </button>
            </div>

            {estaConectadoWA ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-green-900">
                    ¡Robot de WhatsApp Conectado y Respondiendo en Vivo! (+
                    {waStatus.connected_phone || "51937395986"})
                  </p>
                  <p className="text-xs text-green-800 mt-1">
                    Los clientes escriben el repuesto que buscan, eligen cantidad
                    y reciben un enlace a su carrito en la web.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="https://wa.me/51937395986?text=Hola%2C%20vengo%20desde%20la%20web%20de%20Hurios%20Rally%20y%20quisiera%20consultar%20por%20un%20repuesto."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-md bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition"
                  >
                    Abrir WhatsApp →
                  </a>
                  <button
                    onClick={handleDesvincular}
                    disabled={cargandoQR}
                    className="px-3 py-2 rounded-md bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-semibold transition cursor-pointer"
                  >
                    Desvincular
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="flex flex-col items-center justify-center bg-gray-50 border border-gray-200 rounded-lg p-5">
                  {waStatus.qr_data_url ? (
                    <img
                      src={waStatus.qr_data_url}
                      alt="Código QR de WhatsApp"
                      className="w-56 h-56 rounded-md border border-gray-200 bg-white p-2 shadow-sm"
                    />
                  ) : (
                    <div className="w-56 h-56 rounded-md border border-dashed border-gray-300 bg-white flex flex-col items-center justify-center p-4 text-center">
                      <p className="text-xs text-gray-500 mb-3">
                        {cargandoQR
                          ? "Generando código QR..."
                          : "Haz clic para generar el código QR"}
                      </p>
                      <button
                        onClick={handleRefrescarQR}
                        disabled={cargandoQR}
                        className="px-4 py-2 rounded-md bg-[var(--Primary_5)] text-white text-xs font-semibold cursor-pointer"
                      >
                        Generar QR
                      </button>
                    </div>
                  )}
                  <button
                    onClick={handleRefrescarQR}
                    disabled={cargandoQR}
                    className="mt-3 text-xs font-semibold text-[var(--Primary_5)] hover:underline cursor-pointer"
                  >
                    {cargandoQR ? "Actualizando..." : "↻ Actualizar QR"}
                  </button>
                </div>

                <div className="space-y-4">
                  <ol className="text-xs text-gray-700 space-y-2 list-decimal list-inside">
                    <li>
                      Abre <strong>WhatsApp</strong> en el celular con el número{" "}
                      <strong>937 395 986</strong>.
                    </li>
                    <li>
                      Ve a <strong>Dispositivos vinculados</strong> →{" "}
                      <strong>Vincular un dispositivo</strong>.
                    </li>
                    <li>Escanea el código QR mostrado a la izquierda.</li>
                  </ol>
                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-xs font-semibold text-gray-700 mb-2">
                      O vincular con código numérico de 8 dígitos:
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={telefonoVinculacion}
                        onChange={(e) => setTelefonoVinculacion(e.target.value)}
                        className="px-3 py-1.5 text-xs border border-gray-300 rounded-md w-36"
                      />
                      <button
                        onClick={handleGenerarCodigo8Digitos}
                        disabled={cargandoQR}
                        className="px-3 py-1.5 rounded-md bg-[var(--Primary_5)] text-white text-xs font-semibold cursor-pointer"
                      >
                        Obtener código
                      </button>
                    </div>
                    {codigoVinculacion && (
                      <div className="mt-2 p-2.5 rounded-md bg-green-50 border border-green-200">
                        <span className="text-base font-mono font-bold tracking-widest text-green-900">
                          {codigoVinculacion}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {panel ? (
              <HorarioBot config={panel.config} abierto={panel.abierto} onGuardar={guardarHorario} />
            ) : (
              <p className="mt-4 text-xs text-gray-500">{avisoPanel || "Cargando el horario del bot..."}</p>
            )}
          </div>
        )}

        {sinAcceso && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 mb-6 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-amber-900 font-medium">{avisoPanel}</p>
            <button type="button" onClick={() => navigate("/login", { state: { from: "/clasificador-ml" } })} className="px-4 py-2 rounded-md text-xs font-bold text-white bg-[#245682] cursor-pointer">
              Iniciar sesión
            </button>
          </div>
        )}

        <VentasBot enlaces={panel?.enlaces || []} ventas={ventas} />

        {/* Tarjetas KPI Clásicas con Filtro Interactivo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {datosBarrasCategorias.map((cat) => {
            const activo = filtroCategoria === cat.key;
            return (
              <HoverCard key={cat.key}>
              <button
                type="button"
                onClick={() =>
                  setFiltroCategoria(activo ? "TODAS" : cat.key)
                }
                className={`text-left bg-white rounded-lg shadow-md p-4 border-l-4 transition cursor-pointer ${
                  activo ? "ring-2 ring-[#245682]" : "hover:bg-gray-50"
                }`}
                style={{ borderLeftColor: cat.color }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase">
                    {cat.label}
                  </span>
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: `${cat.color}18`,
                      color: cat.color,
                    }}
                  >
                    {cat.pct}%
                  </span>
                </div>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  {cat.count}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {activo ? "Filtro activo (clic para quitar)" : "Clic para filtrar"}
                </p>
              </button>
              </HoverCard>
            );
          })}
        </div>

        {/* DASHBOARD ANALÍTICO ESTILO POWER BI */}
        {mostrarGraficasBI && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Gráfico 1: Barras de Distribución por Intención (Interactivo) */}
            <HoverCard className="lg:col-span-5" ancho={520} escala={1.4}>
            <div className="bg-white rounded-lg shadow-md p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                      Distribución por Tipo de Consulta
                    </h2>
                    <p className="text-xs text-gray-500">
                      Haz clic en una barra para filtrar la bandeja
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#245682] bg-blue-50 px-2.5 py-1 rounded">
                    Total: {historial.length}
                  </span>
                </div>

                {/* Gráfico de Columnas Verticales estilo Power BI */}
                <div className="h-44 flex items-end justify-around gap-3 pt-6 pb-2 px-2 border-b border-gray-200">
                  {datosBarrasCategorias.map((d) => {
                    const heightPct = Math.max(
                      Math.round((d.count / maxCountCat) * 100),
                      12,
                    );
                    const seleccionadoBar = filtroCategoria === d.key;
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() =>
                          setFiltroCategoria(
                            seleccionadoBar ? "TODAS" : d.key,
                          )
                        }
                        className="flex-1 flex flex-col items-center group cursor-pointer h-full justify-end"
                      >
                        <span className="text-xs font-bold text-gray-800 mb-1">
                          {d.count} ({d.pct}%)
                        </span>
                        <div
                          className={`w-full max-w-[48px] rounded-t-md transition-all duration-300 ${
                            seleccionadoBar
                              ? "ring-2 ring-offset-2 ring-[#245682]"
                              : "opacity-90 group-hover:opacity-100"
                          }`}
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: d.color,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Etiquetas del eje X */}
                <div className="flex justify-around gap-2 mt-2 text-center">
                  {datosBarrasCategorias.map((d) => (
                    <div key={d.key} className="flex-1">
                      <p className="text-[11px] font-semibold text-gray-700 leading-tight">
                        {COLOR_INTENCION[d.key].label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                <span>Certeza promedio del clasificador:</span>
                <span className="font-bold text-[#245682]">
                  {confianzaPromedio}%
                </span>
              </div>
            </div>
            </HoverCard>

            {/* Gráfico 2: Indicadores Operativos 24/7 (Gráfico de Anillo + Barras) */}
            <HoverCard className="lg:col-span-3" ancho={520} escala={1.4}>
            <div className="bg-white rounded-lg shadow-md p-5 flex flex-col justify-between">
              <div className="border-b border-gray-100 pb-3 mb-3">
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Impacto Operativo 24/7
                </h2>
                <p className="text-xs text-gray-500">
                  Atención nocturna y automatización
                </p>
              </div>

              {/* Donut Chart SVG para Atención Automática */}
              <div className="flex items-center gap-4 my-2">
                <div className="relative w-24 h-24 shrink-0">
                  <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#e5e7eb"
                      strokeWidth="3.8"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3.8"
                      strokeDasharray={`${pctAutomaticas}, 100`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-base font-bold text-gray-900">
                      {pctAutomaticas}%
                    </span>
                    <span className="text-[9px] text-gray-500 uppercase">
                      Auto
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="font-bold text-gray-900 block">
                      Resolución por Robot
                    </span>
                    <span className="text-gray-500">
                      {totalAutomaticas} de {historial.length} mensajes sin pedir asesor
                    </span>
                  </div>
                  <div className="pt-1">
                    <span className="font-bold text-amber-700 block">
                      Horario Nocturno: {pctNocturnas}%
                    </span>
                    <span className="text-gray-500">
                      {totalNocturnas} consultas fuera de horario
                    </span>
                  </div>
                </div>
              </div>

              {/* Barra comparativa Horario Nocturno vs Diurno */}
              <div className="mt-3 pt-3 border-t border-gray-100">
                <div className="flex justify-between text-xs font-semibold text-gray-700 mb-1">
                  <span>Diurno ({100 - pctNocturnas}%)</span>
                  <span>Nocturno ({pctNocturnas}%)</span>
                </div>
                <div className="w-full h-3 rounded-full bg-amber-400 overflow-hidden flex">
                  <div
                    className="h-full bg-[#245682] transition-all duration-300"
                    style={{ width: `${100 - pctNocturnas}%` }}
                  />
                </div>
              </div>
            </div>
            </HoverCard>

            {/* Gráfico 3: Comparativa de Rendimiento de Algoritmos ML (Barras Horizontales BI) */}
            <HoverCard className="lg:col-span-4" ancho={520} escala={1.4}>
            <div className="bg-white rounded-lg shadow-md p-5 flex flex-col justify-between">
              <div className="border-b border-gray-100 pb-3 mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                    Rendimiento de Modelos ML
                  </h2>
                  <p className="text-xs text-gray-500">
                    Exactitud y Puntaje F1 en conjunto de prueba
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-green-100 text-green-800">
                  Ganador: Reg. Logística
                </span>
              </div>

              <div className="space-y-3 my-auto">
                {MODELOS_COMPARADOS.map((m) => {
                  const f1Pct = Number((m.test_f1 * 100).toFixed(1));
                  const accPct = Number((m.test_accuracy * 100).toFixed(1));
                  return (
                    <div key={m.nombre} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`truncate ${
                            m.ganador
                              ? "font-bold text-[#245682]"
                              : "font-medium text-gray-700"
                          }`}
                        >
                          {m.ganador ? "★ " : ""}
                          {m.nombre}
                        </span>
                        <span className="font-bold text-gray-900 shrink-0 ml-2">
                          F1: {f1Pct}% | Exact: {accPct}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${f1Pct}%`,
                            backgroundColor: m.ganador ? "#245682" : "#94a3b8",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>F1 en validación cruzada por familias (v2.2.0):</span>
                <span className="font-bold text-green-700">79.54%</span>
              </div>
            </div>
            </HoverCard>

          </div>
        )}

        {/* Panel principal: un chat por cliente (Izquierda) + conversación etiquetada (Derecha) */}
        <BandejaChats
          chats={chats}
          enlaces={panel?.enlaces || []}
          ventas={ventas}
          ahoraServidor={panel?.ahora || 0}
          seleccionadoId={seleccionadoId}
          filtro={filtroCategoria}
          aviso={avisoPanel}
          ocupado={ocupadoChat}
          onSeleccionar={setSeleccionadoId}
          onVerTodas={() => setFiltroCategoria("TODAS")}
          onCambiar={cambiarChat}
        />
      </main>

      <Footer />
    </div>
  );
};

export default ClasificadorML;
