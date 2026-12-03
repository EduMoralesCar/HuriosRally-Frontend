import { cabecerasAdmin } from "./bot";

export const ML_SERVICE_URL =
  import.meta.env.VITE_ML_SERVICE_URL ||
  (import.meta.env.DEV
    ? "http://localhost:8000"
    : "https://huriosrally-ml.onrender.com");

export interface ProductoSugeridoML {
  id: number;
  nombre: string;
  categoria: string;
  precio_soles: number;
  stock_disponible: number;
}

export type TipoIntencion =
  | "COTIZACION"
  | "CONSULTA_TECNICA"
  | "ESTADO_PEDIDO"
  | "SPAM"
  // Etiquetas internas del filtro previo (no son clases del modelo)
  | "SALUDO"
  | "ASESOR";

export interface PrediccionMLResponse {
  id_conversacion: string;
  timestamp_primer_mensaje?: string;
  timestamp_respuesta_bot?: string;
  texto_cliente: string;
  texto_normalizado: string;
  intencion_predicha: TipoIntencion;
  confianza_modelo: number;
  probabilidades: Record<string, number>;
  hora_del_dia: number;
  es_fuera_horario: boolean;
  requiere_derivacion_humana: boolean;
  accion_negocio_sugerida: string;
  explicacion_negocio?: string;
  monto_potencial_soles?: number;
  version_modelo?: string;
  hash_modelo?: string;
  umbral_aplicado?: number;
  modo_operacion?: string;
  respuesta_automatica_bot?: string;
  remitente_whatsapp?: string;
  canal?: string;
  modelo_utilizado: string;
  productos_sugeridos_supabase?: ProductoSugeridoML[];
}

export interface WhatsAppBotStatus {
  status: "DISCONNECTED" | "CONNECTING" | "QR_READY" | "CONNECTED" | "STARTING";
  qr_data_url: string | null;
  pairing_code?: string | null;
  connected_phone: string | null;
  connected_name?: string | null;
  target_phone: string;
  last_updated?: string;
}

export interface ModeloComparadoInfo {
  nombre: string;
  cv_f1: number;
  train_f1: number;
  test_accuracy: number;
  test_precision: number;
  test_recall: number;
  test_f1: number;
  ganador: boolean;
}

// Cifras de models/metricas_evaluacion.json (v2.2.0)
export const MODELOS_COMPARADOS: ModeloComparadoInfo[] = [
  {
    nombre: "Regresión Logística Multiclase",
    cv_f1: 0.7954,
    train_f1: 1.0,
    test_accuracy: 0.6601,
    test_precision: 0.6947,
    test_recall: 0.6734,
    test_f1: 0.6533,
    ganador: true,
  },
  {
    nombre: "SVM",
    cv_f1: 0.7641,
    train_f1: 1.0,
    test_accuracy: 0.6897,
    test_precision: 0.7286,
    test_recall: 0.7044,
    test_f1: 0.6858,
    ganador: false,
  },
  {
    nombre: "Random Forest",
    cv_f1: 0.6509,
    train_f1: 1.0,
    test_accuracy: 0.7291,
    test_precision: 0.7698,
    test_recall: 0.7379,
    test_f1: 0.7258,
    ganador: false,
  },
  {
    nombre: "Naive Bayes",
    cv_f1: 0.7468,
    train_f1: 0.9946,
    test_accuracy: 0.6355,
    test_precision: 0.6751,
    test_recall: 0.6481,
    test_f1: 0.6314,
    ganador: false,
  },
];

function normalizarJergaLocal(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/\bbajajita\b/g, "bajaj torito")
    .replace(/\btorito\b/g, "bajaj torito re")
    .replace(/\bplanchado\b/g, "kit cilindro")
    .replace(/\bgalletas?\b/g, "zapata freno")
    .replace(/\btelesc[oó]pica\b/g, "barra telescopica")
    .replace(/\byape[eé]\b/g, "pague yape")
    .replace(/\bporfa\b/g, "por favor")
    .replace(/\bmano\b/g, "amigo")
    .replace(/[^a-záéíóúñ0-9\s#/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function obtenerEstadoWhatsApp(): Promise<WhatsAppBotStatus> {
  try {
    const res = await fetch(`${ML_SERVICE_URL}/whatsapp/status`, { headers: cabecerasAdmin() });
    if (res.ok) {
      return (await res.json()) as WhatsAppBotStatus;
    }
  } catch {
    // fallback
  }
  return {
    status: "DISCONNECTED",
    qr_data_url: null,
    connected_phone: null,
    target_phone: "51937395986",
  };
}

export async function generarQRWhatsApp(): Promise<WhatsAppBotStatus> {
  try {
    await fetch(`${ML_SERVICE_URL}/whatsapp/connect`, { method: "POST", headers: cabecerasAdmin() });
    await new Promise((r) => setTimeout(r, 2200));
    return await obtenerEstadoWhatsApp();
  } catch {
    return await obtenerEstadoWhatsApp();
  }
}

export async function solicitarCodigoVinculacion(
  phone = "51937395986",
): Promise<{ pairing_code?: string; error?: string }> {
  try {
    const res = await fetch(`${ML_SERVICE_URL}/whatsapp/pair-code`, {
      method: "POST",
      headers: cabecerasAdmin(true),
      body: JSON.stringify({ phone }),
    });
    return await res.json();
  } catch {
    return { error: "No se pudo generar el código en este momento." };
  }
}

export async function desvincularWhatsApp(): Promise<WhatsAppBotStatus> {
  try {
    await fetch(`${ML_SERVICE_URL}/whatsapp/logout`, { method: "POST", headers: cabecerasAdmin() });
    await new Promise((r) => setTimeout(r, 1500));
  } catch {
    // ignore
  }
  return await obtenerEstadoWhatsApp();
}

export async function clasificarConsultaML(
  textoCliente: string,
  horaDelDia?: number,
  umbralDecision = 0.68,
  simularFalloServicio = false,
): Promise<PrediccionMLResponse> {
  const limpio = (textoCliente || "").trim();
  if (limpio.length < 2) {
    throw new Error(
      "Entrada inválida rechazada: El mensaje está vacío o tiene menos de 2 caracteres. Ingrese una consulta válida de repuesto, pago o compatibilidad.",
    );
  }
  if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9]/.test(limpio)) {
    throw new Error(
      "Entrada inválida rechazada: El mensaje solo contiene signos o símbolos sin palabras válidas. Ingrese una consulta en texto natural.",
    );
  }
  if (typeof horaDelDia === "number" && (horaDelDia < 0 || horaDelDia > 23 || Number.isNaN(horaDelDia))) {
    throw new Error(
      `Entrada inválida rechazada: La hora ingresada (${horaDelDia}) está fuera del rango permitido [0 a 23 horas].`,
    );
  }
  if (umbralDecision < 0.5 || umbralDecision > 0.95) {
    throw new Error(
      `Entrada inválida rechazada: El umbral de decisión (${umbralDecision}) debe ubicarse entre 0.50 y 0.95.`,
    );
  }

  const ahora = new Date();
  const hora =
    typeof horaDelDia === "number" ? horaDelDia : ahora.getHours();
  const fechaStr = ahora.toLocaleString("es-PE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  if (!simularFalloServicio) {
    try {
      const resMl = await fetch(`${ML_SERVICE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          texto_cliente: limpio,
          hora_del_dia: hora,
          umbral_decision: umbralDecision,
          simular_fallo_servicio: false,
          canal: "WEB_MVP",
        }),
      });
      if (resMl.ok) {
        const data = (await resMl.json()) as PrediccionMLResponse;
        if (data && data.intencion_predicha) {
          const enriquecido: PrediccionMLResponse = {
            ...data,
            timestamp_primer_mensaje: data.timestamp_primer_mensaje || fechaStr,
          };
          return enriquecido;
        }
      }
    } catch {
      // Si el servicio no responde, se usa el respaldo y se deriva a un asesor
    }
  }

  const norm = normalizarJergaLocal(limpio);
  const fueraHorario = hora >= 18 || hora < 8;

  let fallbackIntencion: TipoIntencion = "COTIZACION";
  if (/(yape|plin|pedido|boleta|factura|pague|pagué|despacho|voucher)/.test(norm)) {
    fallbackIntencion = "ESTADO_PEDIDO";
  } else if (/(compatible|calza|medida|humo|fuerza|adapta|suena)/.test(norm)) {
    fallbackIntencion = "CONSULTA_TECNICA";
  }
  const degResult: PrediccionMLResponse = {
    id_conversacion: crypto.randomUUID ? crypto.randomUUID() : `deg-${Date.now()}`,
    timestamp_primer_mensaje: fechaStr,
    texto_cliente: limpio,
    texto_normalizado: norm,
    intencion_predicha: fallbackIntencion,
    confianza_modelo: 0.5,
    probabilidades: {},
    hora_del_dia: hora,
    es_fuera_horario: fueraHorario,
    requiere_derivacion_humana: true,
    version_modelo: "Respaldo manual",
    umbral_aplicado: umbralDecision,
    modo_operacion: "DEGRADACION_CONTROLADA_FALLBACK",
    monto_potencial_soles: 0,
    accion_negocio_sugerida:
      "Servicio ML temporalmente no disponible: se aplicó regla léxica de respaldo y se derivó al asesor (+51 937 395 986).",
    explicacion_negocio:
      "Ante indisponibilidad temporal del servicio de inferencia, se asignó una categoría preventiva por regla léxica y se notificó al asesor de mostrador.",
    respuesta_automatica_bot:
      "Hola, recibimos tu consulta en Hurios Rally E.I.R.L. En este momento nuestro asesor de mostrador (+51 937 395 986) confirmará stock y precio exacto a la brevedad.",
    modelo_utilizado: "Regla Manual de Respaldo (Fallback)",
    productos_sugeridos_supabase: [],
  };
  return degResult;
}
