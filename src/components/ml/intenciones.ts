import type { TipoIntencion } from "../../api/ml";

export const COLOR_INTENCION: Record<
  TipoIntencion,
  { bg: string; text: string; border: string; label: string; dot: string; bar: string }
> = {
  COTIZACION: { bg: "#eff6ff", text: "#1e40af", border: "#bfdbfe", label: "Cotización", dot: "#245682", bar: "#245682" },
  CONSULTA_TECNICA: { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0", label: "Consulta técnica", dot: "#10b981", bar: "#10b981" },
  ESTADO_PEDIDO: { bg: "#fffbeb", text: "#92400e", border: "#fde68a", label: "Estado de pedido", dot: "#f59e0b", bar: "#f59e0b" },
  SALUDO: { bg: "#f0f9ff", text: "#075985", border: "#bae6fd", label: "Saludo", dot: "#0ea5e9", bar: "#0ea5e9" },
  ASESOR: { bg: "#f5f3ff", text: "#5b21b6", border: "#ddd6fe", label: "Pide asesor", dot: "#8b5cf6", bar: "#8b5cf6" },
  SPAM: { bg: "#fef2f2", text: "#991b1b", border: "#fecaca", label: "No deseado", dot: "#ef4444", bar: "#ef4444" },
};

export const CLASES_MODELO: TipoIntencion[] = ["COTIZACION", "CONSULTA_TECNICA", "ESTADO_PEDIDO", "SPAM"];

export const soles = (n: number) => `S/ ${Number(n).toFixed(2)}`;
