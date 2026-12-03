import { API_BASE_URL } from "../config/api";
import { getToken } from "../utils/token";
import { ML_SERVICE_URL, type TipoIntencion } from "./ml";

export interface AnalisisMensaje {
  via: "MODELO" | "FILTRO" | "OPCION" | "IMAGEN" | "ERROR";
  intencion?: TipoIntencion;
  confianza?: number;
  probabilidades?: Record<string, number>;
  texto_modelo?: string;
  modelo?: string;
  version?: string;
  modo?: string;
  umbral?: number;
  requiere_humano?: boolean;
  fuera_horario?: boolean;
  productos?: string[];
}

export interface MensajeChat {
  id: string;
  emisor: "CLIENTE" | "BOT" | "ASESOR";
  texto: string;
  fecha: number;
  analisis: AnalisisMensaje | null;
}

export interface ChatBot {
  id: string;
  nombre: string;
  telefono: string | null;
  pausado: boolean;
  origenPausa: "CLIENTE" | "ASESOR" | "PANEL" | null;
  reactivacion: "AUTO" | "MANUAL";
  pausadoHasta: number | null;
  actualizado: number;
  mensajes: MensajeChat[];
}

export interface HorarioBot {
  siempre: boolean;
  inicio: string;
  fin: string;
}

export interface EnlaceCarrito {
  ref: string;
  chatId: string;
  monto: number;
  fecha: number;
  items: { id: number; nombre: string; cantidad: number }[];
}

export interface PanelBot {
  config: HorarioBot;
  abierto: boolean;
  ahora: number;
  chats: ChatBot[];
  enlaces: EnlaceCarrito[];
}

export interface VentaChat {
  id: number;
  saleId: number;
  ref: string;
  amount: number;
  units: number;
  createdAt: string;
}

export class ErrorAcceso extends Error {}

export function cabecerasAdmin(json = false): Record<string, string> {
  const token = getToken();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function pedir<T>(url: string, cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: cuerpo === undefined ? "GET" : "POST",
    headers: cabecerasAdmin(cuerpo !== undefined),
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (res.status === 401 || res.status === 403) {
    throw new ErrorAcceso("Inicia sesión con una cuenta de administrador para ver los chats.");
  }
  if (!res.ok) throw new Error("No se pudo conectar con el servicio del bot.");
  return (await res.json()) as T;
}

export const obtenerPanelBot = () => pedir<PanelBot>(`${ML_SERVICE_URL}/whatsapp/panel`);

export const cambiarChatBot = (
  id: string,
  cambio: { accion?: "pausar" | "reactivar"; reactivacion?: "AUTO" | "MANUAL" },
) => pedir<PanelBot>(`${ML_SERVICE_URL}/whatsapp/chat`, { id, ...cambio });

export const guardarHorarioBot = (horario: HorarioBot) =>
  pedir<PanelBot>(`${ML_SERVICE_URL}/whatsapp/config`, horario);

export const obtenerVentasBot = () => pedir<VentaChat[]>(`${API_BASE_URL}/api/bot/ventas`);
