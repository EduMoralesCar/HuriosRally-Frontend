import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import {
  ML_SERVICE_URL,
  MODELOS_COMPARADOS,
  clasificarConsultaML,
  desvincularWhatsApp,
  generarQRWhatsApp,
  obtenerEstadoWhatsApp,
  obtenerHistorialConsultasML,
  solicitarCodigoVinculacion,
  type PrediccionMLResponse,
  type TipoIntencion,
  type WhatsAppBotStatus,
} from "../api/ml";
import { getRole, getToken } from "../utils/token";
import {
  IconActivity,
  IconAlertTriangle,
  IconCheck,
  IconMessageSquare,
  IconQrCode,
  IconRefresh,
  IconSearch,
  IconSend,
  IconSmartphone,
} from "../components/ui/Icons";

const HISTORIAL_BASE: PrediccionMLResponse[] = [
  {
    id_conversacion: "base-cot-01",
    timestamp_primer_mensaje: "Hoy, 20:15",
    texto_cliente:
      "Buenas noches amigo, ¿tienes cilindro completo para Torito Bajaj 4T y a cuánto sale?",
    texto_normalizado:
      "buenas noches amigo tienes cilindro completo para bajaj torito re 4t y a cuanto sale",
    intencion_predicha: "COTIZACION",
    confianza_modelo: 0.964,
    probabilidades: {
      COTIZACION: 0.964,
      CONSULTA_TECNICA: 0.022,
      ESTADO_PEDIDO: 0.009,
      SPAM: 0.005,
    },
    hora_del_dia: 20,
    es_fuera_horario: true,
    requiere_derivacion_humana: false,
    accion_negocio_sugerida:
      "Enviar cotización con stock verificado e enlace directo al catálogo web.",
    explicacion_negocio:
      "Intención comercial directa de compra fuera de horario (20:15). Respuesta inmediata con precio y stock.",
    monto_potencial_soles: 185.0,
    version_modelo: "v2.1.0-PROY-20261124",
    hash_modelo: "3e43fb2482f6",
    umbral_aplicado: 0.68,
    modo_operacion: "INFERENCIA_NORMAL",
    respuesta_automatica_bot:
      "Contamos con Cilindro Completo Torito Bajaj 4T RE 205 a S/ 185.00 (Stock 23 uds.) en tienda Comas. Puedes comprarlo en línea 24/7 con Yape o tarjeta.",
    remitente_whatsapp: "+51 9** *** *14",
    canal: "WhatsApp",
    modelo_utilizado: "Regresión Logística Multiclase PROY (C=1.0)",
    productos_sugeridos_supabase: [
      {
        id: 4574,
        nombre: "Cilindro Completo Torito Bajaj 4T RE 205",
        categoria: "Motor",
        precio_soles: 185.0,
        stock_disponible: 23,
      },
    ],
  },
  {
    id_conversacion: "base-tec-02",
    timestamp_primer_mensaje: "Hoy, 19:42",
    texto_cliente:
      "Maestro, este kit de discos de embrague le hace a mi Bajaj Torito año 2019 o solo 2021?",
    texto_normalizado:
      "maestro este kit de discos de embrague le hace a mi bajaj torito ano 2019 o solo 2021",
    intencion_predicha: "CONSULTA_TECNICA",
    confianza_modelo: 0.921,
    probabilidades: {
      COTIZACION: 0.051,
      CONSULTA_TECNICA: 0.921,
      ESTADO_PEDIDO: 0.018,
      SPAM: 0.01,
    },
    hora_del_dia: 19,
    es_fuera_horario: true,
    requiere_derivacion_humana: false,
    accion_negocio_sugerida:
      "Responder compatibilidad técnica de repuesto y sugerir pieza exacta.",
    explicacion_negocio:
      "Consulta técnica de preventa y compatibilidad por modelo y año.",
    monto_potencial_soles: 42.0,
    version_modelo: "v2.1.0-PROY-20261124",
    hash_modelo: "3e43fb2482f6",
    umbral_aplicado: 0.68,
    modo_operacion: "INFERENCIA_NORMAL",
    respuesta_automatica_bot:
      "El Kit de Discos de Embrague Kevlar Bajaj Torito (S/ 42.00, Stock 34 uds.) es compatible con Bajaj Torito 4T años 2018-2023.",
    remitente_whatsapp: "+51 9** *** *82",
    canal: "WhatsApp",
    modelo_utilizado: "Regresión Logística Multiclase PROY (C=1.0)",
    productos_sugeridos_supabase: [
      {
        id: 9,
        nombre: "Kit de Discos de Embrague Kevlar Bajaj Torito",
        categoria: "Transmisión",
        precio_soles: 42.0,
        stock_disponible: 34,
      },
    ],
  },
  {
    id_conversacion: "base-ped-03",
    timestamp_primer_mensaje: "Hoy, 16:08",
    texto_cliente:
      "Ya hice el Yape de mi pedido de pastillas de freno hace 15 minutos, código 481920, confirman envío?",
    texto_normalizado:
      "ya hice el yape de mi pedido de pastillas de freno hace 15 minutos codigo 481920 confirman envio",
    intencion_predicha: "ESTADO_PEDIDO",
    confianza_modelo: 0.948,
    probabilidades: {
      COTIZACION: 0.021,
      CONSULTA_TECNICA: 0.014,
      ESTADO_PEDIDO: 0.948,
      SPAM: 0.017,
    },
    hora_del_dia: 16,
    es_fuera_horario: false,
    requiere_derivacion_humana: false,
    accion_negocio_sugerida:
      "Validar número de pedido en sistema de boletas/facturas y confirmar despacho.",
    explicacion_negocio:
      "Seguimiento posventa o verificación de comprobante pagado.",
    monto_potencial_soles: 0,
    version_modelo: "v2.1.0-PROY-20261124",
    hash_modelo: "3e43fb2482f6",
    umbral_aplicado: 0.68,
    modo_operacion: "INFERENCIA_NORMAL",
    respuesta_automatica_bot:
      "Tu comprobante y número de seguimiento están registrados en la sección Mis Pedidos de nuestra web. Si requieres confirmación directa, indícanos el #ID de pedido.",
    remitente_whatsapp: "+51 9** *** *39",
    canal: "WhatsApp",
    modelo_utilizado: "Regresión Logística Multiclase PROY (C=1.0)",
  },
  {
    id_conversacion: "base-spam-04",
    timestamp_primer_mensaje: "Hoy, 14:22",
    texto_cliente:
      "Aprovecha préstamo inmediato sin papeleos hoy mismo, escríbenos al link promocional",
    texto_normalizado:
      "aprovecha prestamo inmediato sin papeleos hoy mismo escribenos al link promocional",
    intencion_predicha: "SPAM",
    confianza_modelo: 0.972,
    probabilidades: {
      COTIZACION: 0.008,
      CONSULTA_TECNICA: 0.007,
      ESTADO_PEDIDO: 0.013,
      SPAM: 0.972,
    },
    hora_del_dia: 14,
    es_fuera_horario: false,
    requiere_derivacion_humana: false,
    accion_negocio_sugerida:
      "Descartar mensaje automáticamente sin consumir tiempo de atención.",
    explicacion_negocio: "Mensaje promocional externo filtrado como SPAM.",
    monto_potencial_soles: 0,
    version_modelo: "v2.1.0-PROY-20261124",
    hash_modelo: "3e43fb2482f6",
    umbral_aplicado: 0.8,
    modo_operacion: "INFERENCIA_NORMAL",
    respuesta_automatica_bot:
      "[Filtro SPAM automático — No se envía respuesta ni alerta al vendedor]",
    remitente_whatsapp: "+51 9** *** *01",
    canal: "WhatsApp",
    modelo_utilizado: "Regresión Logística Multiclase PROY (C=1.0)",
  },
];

const EJEMPLOS_RAPIDOS: Array<{ label: string; texto: string; hora: number }> = [
  {
    label: "Cotización nocturna",
    texto: "Buenas noches, tienes carburador para Torito Bajaj RE 205 y a cuánto sale con entrega hoy?",
    hora: 21,
  },
  {
    label: "Consulta técnica",
    texto: "Maestro, el amortiguador delantero de TVS King le hace a una Torito Bajaj 2020?",
    hora: 19,
  },
  {
    label: "Estado de pedido",
    texto: "Ya pagué con Yape mis zapatas de freno, a qué hora sale el envío para Comas?",
    hora: 15,
  },
  {
    label: "SPAM comercial",
    texto: "Gana dinero fácil desde tu celular invirtiendo hoy en nuestro grupo VIP",
    hora: 12,
  },
];

const INTENT_STYLES: Record<TipoIntencion, { label: string; badge: string }> = {
  COTIZACION: {
    label: "Cotización",
    badge: "bg-[#EBF3FA] text-[#27557a] border-[#27557a]/20",
  },
  CONSULTA_TECNICA: {
    label: "Consulta técnica",
    badge: "bg-[#F3F9FF] text-slate-800 border-slate-300",
  },
  ESTADO_PEDIDO: {
    label: "Estado de pedido",
    badge: "bg-[#F0FDF4] text-[#15803D] border-green-200",
  },
  SPAM: {
    label: "SPAM",
    badge: "bg-[#FEF2F2] text-[#DC2626] border-red-200",
  },
};

export function ClasificadorML() {
  const navigate = useNavigate();

  const [consultas, setConsultas] =
    useState<PrediccionMLResponse[]>(HISTORIAL_BASE);
  const [seleccionado, setSeleccionado] = useState<PrediccionMLResponse>(
    HISTORIAL_BASE[0],
  );
  const [filtroIntencion, setFiltroIntencion] = useState<string>("TODAS");
  const [busqueda, setBusqueda] = useState("");
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  // Estado Demo En Vivo
  const [textoDemo, setTextoDemo] = useState(
    "Buenas noches, tienes kit de pistón standard para Bajaj Torito 4T y cuánto cuesta?",
  );
  const [horaDemo, setHoraDemo] = useState<number>(21);
  const [simularFallo, setSimularFallo] = useState(false);
  const [clasificando, setClasificando] = useState(false);
  const [errorDemo, setErrorDemo] = useState<string | null>(null);
  const [ultimoResultado, setUltimoResultado] =
    useState<PrediccionMLResponse | null>(null);
  const [latenciaMs, setLatenciaMs] = useState<number | null>(null);

  // Estado WhatsApp Bot
  const [waStatus, setWaStatus] = useState<WhatsAppBotStatus>({
    status: "DISCONNECTED",
    qr_data_url: null,
    connected_phone: null,
    target_phone: "51937395986",
  });
  const [telefonoVinculacion, setTelefonoVinculacion] = useState("51937395986");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [waLoading, setWaLoading] = useState(false);
  const [waFeedback, setWaFeedback] = useState<string | null>(null);

  const cargarHistorial = useCallback(async () => {
    try {
      setCargandoHistorial(true);
      const lista = await obtenerHistorialConsultasML(HISTORIAL_BASE);
      setConsultas(lista);
      if (lista.length > 0) {
        setSeleccionado((prev) =>
          lista.find((x) => x.id_conversacion === prev?.id_conversacion) ||
          lista[0],
        );
      }
    } finally {
      setCargandoHistorial(false);
    }
  }, []);

  const refrescarWhatsApp = useCallback(async () => {
    const st = await obtenerEstadoWhatsApp();
    setWaStatus(st);
  }, []);

  useEffect(() => {
    if (!getToken() || getRole() !== "ADMINISTRADOR") {
      navigate("/login");
      return;
    }

    void cargarHistorial();
    void refrescarWhatsApp();

    const timer = window.setInterval(() => {
      void refrescarWhatsApp();
    }, 6000);

    return () => {
      window.clearInterval(timer);
    };
  }, [navigate, cargarHistorial, refrescarWhatsApp]);

  const handleClasificar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDemo(null);
    setClasificando(true);
    const t0 = performance.now();

    try {
      const resultado = await clasificarConsultaML(
        textoDemo,
        horaDemo,
        0.68,
        simularFallo,
      );
      const t1 = performance.now();
      setLatenciaMs(Math.max(1, Math.round(t1 - t0)));
      setUltimoResultado(resultado);
      setConsultas((prev) => [resultado, ...prev]);
      setSeleccionado(resultado);
    } catch (err) {
      setErrorDemo(
        err instanceof Error
          ? err.message
          : "Error al ejecutar la clasificación",
      );
    } finally {
      setClasificando(false);
    }
  };

  const handleGenerarQR = async () => {
    setWaLoading(true);
    setWaFeedback(null);
    setPairingCode(null);
    try {
      const st = await generarQRWhatsApp();
      setWaStatus(st);
    } finally {
      setWaLoading(false);
    }
  };

  const handleSolicitarCodigo = async () => {
    setWaLoading(true);
    setWaFeedback(null);
    try {
      const res = await solicitarCodigoVinculacion(telefonoVinculacion);
      if (res.pairing_code) {
        setPairingCode(res.pairing_code);
        setWaFeedback("Código de vinculación generado");
      } else {
        setWaFeedback(
          res.error || "No se pudo obtener código de vinculación",
        );
      }
    } finally {
      setWaLoading(false);
    }
  };

  const handleDesvincularWA = async () => {
    setWaLoading(true);
    setWaFeedback(null);
    setPairingCode(null);
    try {
      const st = await desvincularWhatsApp();
      setWaStatus(st);
      setWaFeedback("Sesión de WhatsApp desvinculada");
    } finally {
      setWaLoading(false);
    }
  };

  const consultasFiltradas = useMemo(() => {
    return consultas.filter((c) => {
      if (filtroIntencion === "REVISION") {
        if (!c.requiere_derivacion_humana) return false;
      } else if (
        filtroIntencion !== "TODAS" &&
        c.intencion_predicha !== filtroIntencion
      ) {
        return false;
      }

      if (busqueda.trim()) {
        const q = busqueda.toLowerCase().trim();
        return (
          c.texto_cliente.toLowerCase().includes(q) ||
          c.intencion_predicha.toLowerCase().includes(q) ||
          (c.accion_negocio_sugerida || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [consultas, filtroIntencion, busqueda]);

  const fueraHorarioCount = useMemo(
    () => consultas.filter((c) => c.es_fuera_horario).length,
    [consultas],
  );
  const derivadasCount = useMemo(
    () => consultas.filter((c) => c.requiere_derivacion_humana).length,
    [consultas],
  );

  const estaConectadoWA = waStatus.status === "CONNECTED";

  return (
    <AdminLayout
      title="Clasificador ML y WhatsApp"
      subtitle="Modelo v2.1.0-PROY-20261124 · Regresión Logística Multiclase y canal +51 937 395 986"
      headerActions={
        <button
          type="button"
          onClick={() => void cargarHistorial()}
          disabled={cargandoHistorial}
          className="h-9 px-3 rounded-lg border border-slate-200/80 bg-white hover:bg-[#F3F9FF] text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <IconRefresh
            size={14}
            className={cargandoHistorial ? "animate-spin" : ""}
          />
          <span className="hidden sm:inline">Sincronizar historial</span>
        </button>
      }
    >
      {/* Banda técnica del modelo servido */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#15803D]" />
            <span className="font-semibold text-[#0C1424]">
              Regresión Logística Multiclase
            </span>
          </div>
          <span className="font-mono-num text-slate-600">
            Versión: <strong className="text-[#0C1424]">v2.1.0-PROY-20261124</strong>
          </span>
          <span className="font-mono-num text-slate-600">
            Hash: <strong className="text-[#0C1424]">3e43fb2482f6</strong>
          </span>
          <span className="font-mono-num text-slate-600">
            Peso: <strong className="text-[#0C1424]">68.3 KB</strong>
          </span>
          <span className="font-mono-num text-slate-600">
            Umbrales: <strong className="text-[#0C1424]">0.68 / 0.80</strong>
          </span>
        </div>

        <span className="font-mono-num text-[11px] text-slate-500">
          Endpoint: {ML_SERVICE_URL}
        </span>
      </section>

      {/* 4 KPIs de rendimiento */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500">
            CV F1-Macro (5-Fold)
          </span>
          <p className="font-mono-num text-2xl font-semibold text-[#27557a]">
            96.57%
          </p>
          <p className="font-mono-num text-xs text-slate-500">
            Desv. estándar ± 1.65% · Test F1 95.23%
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500">
            Validación externa (30 reales)
          </span>
          <p className="font-mono-num text-2xl font-semibold text-[#0C1424]">
            93.33%
          </p>
          <p className="font-mono-num text-xs text-[#15803D] font-medium">
            28 / 30 chats reales acertados
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500">
            Consultas en bandeja
          </span>
          <p className="font-mono-num text-2xl font-semibold text-[#0C1424]">
            {consultas.length}
          </p>
          <p className="font-mono-num text-xs text-slate-500">
            {fueraHorarioCount} fuera de horario comercial
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500">
            Derivación humana (&lt; 0.68)
          </span>
          <p className="font-mono-num text-2xl font-semibold text-[#0C1424]">
            {derivadasCount}
          </p>
          <p className="font-mono-num text-xs text-slate-500">
            ROC-AUC OVR 0.9956 · Test Acc 94.90%
          </p>
        </div>
      </section>

      {/* Fila Principal: Demo En Vivo (7 cols) + WhatsApp Bot (5 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Demo Funcional en Vivo */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0C1424] inline-flex items-center gap-2">
                <IconActivity size={16} className="text-[#27557a]" />
                Demo funcional de inferencia en vivo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Prueba mensajes en lenguaje natural peruano y evalúa respuesta y catálogo
              </p>
            </div>
            {latenciaMs !== null && (
              <span className="font-mono-num text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-2.5 py-1 rounded">
                {latenciaMs} ms
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {EJEMPLOS_RAPIDOS.map((ej) => (
              <button
                key={ej.label}
                type="button"
                onClick={() => {
                  setTextoDemo(ej.texto);
                  setHoraDemo(ej.hora);
                  setErrorDemo(null);
                }}
                className="h-8 px-3 rounded-lg bg-[#F3F9FF] hover:bg-[#EBF3FA] border border-slate-200/80 text-xs font-medium text-slate-700 hover:text-[#27557a] cursor-pointer"
              >
                {ej.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleClasificar} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Mensaje del cliente
              </label>
              <textarea
                rows={3}
                value={textoDemo}
                onChange={(e) => setTextoDemo(e.target.value)}
                placeholder="Escribe una consulta de repuesto, compatibilidad o pedido"
                className="w-full rounded-lg border border-slate-300 p-3 text-sm text-[#0C1424] outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-slate-700">
                  Hora simulada (0-23h)
                </label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={horaDemo}
                  onChange={(e) =>
                    setHoraDemo(
                      Math.min(23, Math.max(0, Number(e.target.value) || 0)),
                    )
                  }
                  className="w-20 h-9 px-2.5 rounded-lg border border-slate-300 font-mono-num text-xs text-[#0C1424] outline-none focus:border-[#27557a]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simularFallo}
                  onChange={(e) => setSimularFallo(e.target.checked)}
                  className="accent-[#27557a]"
                />
                Simular degradación controlada
              </label>
            </div>

            {errorDemo && (
              <div className="bg-[#FEF2F2] border border-red-200 text-[#DC2626] px-3.5 py-2.5 rounded-lg text-xs font-medium">
                {errorDemo}
              </div>
            )}

            <button
              type="submit"
              disabled={clasificando}
              className="h-10 px-5 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <IconSend size={14} />
              {clasificando ? "Clasificando..." : "Clasificar consulta"}
            </button>
          </form>

          {ultimoResultado && (
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded border text-xs font-medium ${
                      INTENT_STYLES[ultimoResultado.intencion_predicha].badge
                    }`}
                  >
                    {INTENT_STYLES[ultimoResultado.intencion_predicha].label}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[#0C1424]">
                    Confianza {(ultimoResultado.confianza_modelo * 100).toFixed(1)}%
                  </span>
                </div>

                {typeof ultimoResultado.monto_potencial_soles === "number" &&
                  ultimoResultado.monto_potencial_soles > 0 && (
                    <span className="font-mono-num text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-2.5 py-1 rounded">
                      Valor potencial: S/{" "}
                      {ultimoResultado.monto_potencial_soles.toFixed(2)}
                    </span>
                  )}
              </div>

              {ultimoResultado.requiere_derivacion_humana && (
                <div className="bg-[#FFFBEB] border border-amber-200 rounded-lg p-3 text-xs text-[#B45309] inline-flex items-center gap-2 w-full">
                  <IconAlertTriangle size={15} />
                  <span>
                    Confianza inferior al umbral 0.68: derivado a revisión humana.
                  </span>
                </div>
              )}

              {ultimoResultado.explicacion_negocio && (
                <p className="text-xs text-slate-600">
                  {ultimoResultado.explicacion_negocio}
                </p>
              )}

              {ultimoResultado.respuesta_automatica_bot && (
                <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                  <span className="text-[11px] font-medium text-[#27557a]">
                    Respuesta automática del bot
                  </span>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {ultimoResultado.respuesta_automatica_bot}
                  </p>
                </div>
              )}

              {ultimoResultado.productos_sugeridos_supabase &&
                ultimoResultado.productos_sugeridos_supabase.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-slate-700">
                      Repuestos vinculados en PostgreSQL
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ultimoResultado.productos_sugeridos_supabase.map((p) => (
                        <div
                          key={p.id}
                          className="border border-slate-200/80 rounded-lg p-3 bg-white flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#0C1424] truncate">
                              {p.nombre}
                            </p>
                            <p className="text-slate-500">{p.categoria}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono-num font-semibold text-[#27557a]">
                              S/ {p.precio_soles.toFixed(2)}
                            </p>
                            <p className="font-mono-num text-[11px] text-slate-500">
                              Stock {p.stock_disponible}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Panel Bot WhatsApp */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0C1424] inline-flex items-center gap-2">
                <IconSmartphone size={16} className="text-[#27557a]" />
                Canal WhatsApp Bot
              </h2>
              <p className="font-mono-num text-xs text-slate-500 mt-0.5">
                +{waStatus.connected_phone || waStatus.target_phone || "51937395986"}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
                estaConectadoWA
                  ? "bg-[#F0FDF4] text-[#15803D] border-green-200"
                  : "bg-[#F3F9FF] text-slate-700 border-slate-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  estaConectadoWA ? "bg-[#15803D]" : "bg-[#B45309]"
                }`}
              />
              {waStatus.status}
            </span>
          </div>

          {waStatus.last_updated && (
            <p className="font-mono-num text-xs text-slate-500">
              Última verificación: {waStatus.last_updated}
            </p>
          )}

          {waStatus.qr_data_url ? (
            <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-xl p-4 flex flex-col items-center gap-2">
              <img
                src={waStatus.qr_data_url}
                alt="Código QR para vincular WhatsApp"
                className="w-44 h-44 rounded-lg border border-slate-200 bg-white p-1.5 object-contain"
              />
              <span className="text-xs text-slate-600">
                Escanea desde Dispositivos vinculados en WhatsApp
              </span>
            </div>
          ) : (
            <div className="bg-[#F3F9FF] border border-slate-200/80 rounded-xl p-5 flex items-center gap-3 text-xs text-slate-600">
              <IconQrCode size={22} className="text-[#27557a] shrink-0" />
              <span>
                {estaConectadoWA
                  ? "Sesión activa escuchando consultas entrantes en tiempo real."
                  : "Genera un código QR o código numérico de 8 caracteres para vincular la línea empresarial."}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={waLoading}
              onClick={() => void handleGenerarQR()}
              className="flex-1 h-9 px-3 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              Generar QR
            </button>
            <button
              type="button"
              disabled={waLoading}
              onClick={() => void refrescarWhatsApp()}
              className="h-9 px-3 rounded-lg bg-[#E3E8F6] hover:bg-slate-200/80 text-slate-800 text-xs font-medium cursor-pointer"
            >
              Estado
            </button>
            {estaConectadoWA && (
              <button
                type="button"
                disabled={waLoading}
                onClick={() => void handleDesvincularWA()}
                className="h-9 px-3 rounded-lg border border-red-200 bg-white hover:bg-[#FEF2F2] text-[#DC2626] text-xs font-medium cursor-pointer"
              >
                Desvincular
              </button>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <label className="block text-xs font-medium text-slate-700">
              Vincular por código numérico
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={telefonoVinculacion}
                onChange={(e) =>
                  setTelefonoVinculacion(e.target.value.replace(/\D/g, ""))
                }
                placeholder="51937395986"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono-num text-xs text-[#0C1424] outline-none focus:border-[#27557a]"
              />
              <button
                type="button"
                disabled={waLoading || telefonoVinculacion.length < 9}
                onClick={() => void handleSolicitarCodigo()}
                className="h-9 px-3.5 rounded-lg bg-[#E3E8F6] hover:bg-slate-200/80 text-slate-800 text-xs font-medium cursor-pointer"
              >
                Solicitar
              </button>
            </div>
            {pairingCode && (
              <div className="bg-[#EBF3FA] border border-[#27557a]/20 rounded-lg p-2.5 text-center font-mono-num text-base font-semibold tracking-widest text-[#27557a]">
                {pairingCode}
              </div>
            )}
            {waFeedback && (
              <p className="text-xs text-slate-600">{waFeedback}</p>
            )}
          </div>
        </div>
      </section>

      {/* Bandeja Master-Detail de consultas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lista izquierda */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0C1424] inline-flex items-center gap-2">
              <IconMessageSquare size={16} className="text-[#27557a]" />
              Bandeja de consultas ({consultasFiltradas.length})
            </h2>
          </div>

          <div className="relative">
            <IconSearch
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar por texto o intención"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs text-[#0C1424] outline-none focus:border-[#27557a]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              ["TODAS", "Todas"],
              ["COTIZACION", "Cotización"],
              ["CONSULTA_TECNICA", "Técnica"],
              ["ESTADO_PEDIDO", "Pedidos"],
              ["SPAM", "SPAM"],
              ["REVISION", "Revisión"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFiltroIntencion(key)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                  filtroIntencion === key
                    ? "bg-[#27557a] text-white"
                    : "bg-[#F3F9FF] text-slate-700 hover:bg-slate-200/70"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {consultasFiltradas.map((item) => {
              const isSelected =
                seleccionado?.id_conversacion === item.id_conversacion;
              return (
                <button
                  key={item.id_conversacion}
                  type="button"
                  onClick={() => setSeleccionado(item)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2 ${
                    isSelected
                      ? "border-[#27557a] bg-[#EBF3FA]/60"
                      : "border-slate-200/80 bg-white hover:bg-[#F3F9FF]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                        INTENT_STYLES[item.intencion_predicha].badge
                      }`}
                    >
                      {INTENT_STYLES[item.intencion_predicha].label}
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-500">
                      {(item.confianza_modelo * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-[#0C1424] line-clamp-2">
                    {item.texto_cliente}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{item.timestamp_primer_mensaje || "Reciente"}</span>
                    {item.es_fuera_horario && (
                      <span className="text-[#27557a] font-medium">
                        Nocturno ({item.hora_del_dia}h)
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalle derecho */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-xl p-6 space-y-5">
          {seleccionado ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <span className="font-mono-num text-xs text-slate-500">
                    ID {seleccionado.id_conversacion}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded border text-xs font-medium ${
                        INTENT_STYLES[seleccionado.intencion_predicha].badge
                      }`}
                    >
                      {INTENT_STYLES[seleccionado.intencion_predicha].label}
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-[#27557a]">
                      {(seleccionado.confianza_modelo * 100).toFixed(2)}%
                    </span>
                  </div>
                </div>
                <span className="font-mono-num text-xs text-slate-500">
                  {seleccionado.version_modelo || "v2.1.0-PROY-20261124"} ·{" "}
                  {seleccionado.hash_modelo || "3e43fb2482f6"}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-500">
                  Texto original recibido
                </span>
                <p className="bg-[#F3F9FF] border border-slate-200/80 rounded-lg p-3.5 text-sm text-[#0C1424]">
                  {seleccionado.texto_cliente}
                </p>
                <p className="font-mono-num text-[11px] text-slate-500">
                  Normalizado: {seleccionado.texto_normalizado}
                </p>
              </div>

              {/* Probabilidades por clase */}
              <div className="space-y-2.5">
                <span className="text-xs font-medium text-slate-700">
                  Distribución de probabilidad
                </span>
                {Object.entries(seleccionado.probabilidades || {}).map(
                  ([clase, prob]) => {
                    const pct = Math.round(Number(prob || 0) * 100);
                    return (
                      <div key={clase} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {clase}
                          </span>
                          <span className="font-mono-num text-[#0C1424]">
                            {(Number(prob || 0) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 bg-[#E3E8F6] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#27557a] rounded-full"
                            style={{ width: `${Math.max(1, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  },
                )}
              </div>

              <div className="bg-[#EBF3FA]/60 border border-[#27557a]/15 rounded-lg p-4 space-y-1.5 text-xs">
                <p className="font-semibold text-[#27557a]">
                  Acción comercial sugerida
                </p>
                <p className="text-slate-700">
                  {seleccionado.accion_negocio_sugerida}
                </p>
                {seleccionado.respuesta_automatica_bot && (
                  <p className="text-slate-600 pt-1 border-t border-[#27557a]/10">
                    <strong className="text-slate-800">Bot:</strong>{" "}
                    {seleccionado.respuesta_automatica_bot}
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              Selecciona una consulta de la bandeja para inspeccionar detalles.
            </p>
          )}
        </div>
      </section>

      {/* Tabla Comparativa de Modelos */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0C1424]">
              Comparativa verificada de modelos (5-Fold CV sobre Train = 392, Test = 98)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Selección estricta por mayor F1-Macro en Validación Cruzada sin fuga al conjunto de prueba
            </p>
          </div>
          <span className="font-mono-num text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-2.5 py-1 rounded inline-flex items-center gap-1">
            <IconCheck size={13} />
            +10.40 pts vs APF3 corregido
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Modelo</th>
                <th className="py-2.5 px-3 font-medium text-right">CV F1-Macro</th>
                <th className="py-2.5 px-3 font-medium text-right">Train F1</th>
                <th className="py-2.5 px-3 font-medium text-right">Test Accuracy</th>
                <th className="py-2.5 px-3 font-medium text-right">Test Precision</th>
                <th className="py-2.5 px-3 font-medium text-right">Test Recall</th>
                <th className="py-2.5 pl-3 font-medium text-right">Test F1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MODELOS_COMPARADOS.map((m) => (
                <tr
                  key={m.nombre}
                  className={
                    m.ganador
                      ? "bg-[#EBF3FA]/60 font-medium text-[#0C1424]"
                      : "hover:bg-[#F3F9FF]"
                  }
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span>{m.nombre}</span>
                      {m.ganador && (
                        <span className="px-2 py-0.5 rounded bg-[#27557a] text-white text-[10px] font-medium">
                          Ganador CV
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {(m.cv_f1 * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {(m.train_f1 * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {(m.test_accuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {(m.test_precision * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {(m.test_recall * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-num font-semibold text-[#27557a]">
                    {(m.test_f1 * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}

export default ClasificadorML;
