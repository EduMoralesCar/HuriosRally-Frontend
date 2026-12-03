import React, { useState } from "react";
import type { HorarioBot as Horario } from "../../api/bot";

/** Rango de atención del bot (hora de Perú). */
const HorarioBot: React.FC<{
  config: Horario;
  abierto: boolean;
  onGuardar: (horario: Horario) => Promise<void>;
}> = ({ config, abierto, onGuardar }) => {
  const [form, setForm] = useState<Horario>(config);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const editar = (cambio: Partial<Horario>) => {
    setForm({ ...form, ...cambio });
    setMensaje(null);
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      await onGuardar({ siempre: form.siempre, inicio: form.inicio, fin: form.fin });
      setMensaje("Horario guardado.");
    } catch {
      setMensaje("No se pudo guardar. Revisa las horas e inténtalo de nuevo.");
    }
    setGuardando(false);
  };

  return (
    <div className="mt-5 pt-4 border-t border-gray-200">
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <h3 className="text-sm font-bold text-gray-900">Horario de atención del bot</h3>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${abierto ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
          {abierto ? "Atendiendo ahora" : "Fuera de horario ahora"}
        </span>
      </div>
      <div className="flex items-center gap-4 flex-wrap text-xs text-gray-700">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.siempre} onChange={(e) => editar({ siempre: e.target.checked })} />
          Atender las 24 horas
        </label>
        <label className="flex items-center gap-2">
          Desde
          <input type="time" value={form.inicio} disabled={form.siempre} onChange={(e) => editar({ inicio: e.target.value })} className="px-2 py-1.5 border border-gray-300 rounded-md disabled:opacity-50" />
        </label>
        <label className="flex items-center gap-2">
          Hasta
          <input type="time" value={form.fin} disabled={form.siempre} onChange={(e) => editar({ fin: e.target.value })} className="px-2 py-1.5 border border-gray-300 rounded-md disabled:opacity-50" />
        </label>
        <button type="button" onClick={guardar} disabled={guardando || !form.inicio || !form.fin} className="px-4 py-2 rounded-md bg-[var(--Primary_5)] text-white font-semibold cursor-pointer disabled:opacity-60">
          {guardando ? "Guardando..." : "Guardar horario"}
        </button>
        {mensaje && <span className="font-semibold">{mensaje}</span>}
      </div>
      <p className="mt-2 text-[11px] text-gray-500">
        Hora de Perú. Fuera del horario el bot no responde; los mensajes igual aparecen en el panel.
      </p>
    </div>
  );
};

export default HorarioBot;
