import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ESPERA_MS = 700;

const dentro = (r: DOMRect, x: number, y: number) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/** Tarjeta que, al dejar el mouse encima, se abre ampliada en un modal. */
const HoverCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  ancho?: number;
  escala?: number;
}> = ({ children, className = "", ancho = 320, escala = 1.8 }) => {
  const [abierto, setAbierto] = useState(false);
  const origen = useRef<HTMLDivElement>(null);
  const ampliada = useRef<HTMLDivElement>(null);
  const espera = useRef<number | undefined>(undefined);
  const entro = useRef(false);

  const cancelar = () => window.clearTimeout(espera.current);
  const programar = () => {
    cancelar();
    espera.current = window.setTimeout(() => {
      entro.current = false;
      setAbierto(true);
    }, ESPERA_MS);
  };

  useEffect(() => cancelar, []);

  useEffect(() => {
    if (!abierto) return;
    // Se cierra al sacar el mouse del modal (una vez que entró)
    const mover = (e: MouseEvent) => {
      const modal = ampliada.current?.getBoundingClientRect();
      if (!modal) return;
      if (dentro(modal, e.clientX, e.clientY)) entro.current = true;
      else if (entro.current) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("mousemove", mover);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("mousemove", mover);
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <>
      <div ref={origen} className={`grid ${className}`} onMouseEnter={programar} onMouseLeave={cancelar} onClick={cancelar}>
        {children}
      </div>
      {abierto &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setAbierto(false)}
          >
            <div ref={ampliada} role="dialog" aria-modal="true" className="relative max-h-[92vh] overflow-auto">
              <div className="grid" style={{ zoom: escala, width: `min(${ancho}px, ${92 / escala}vw)` }}>
                {children}
              </div>
            </div>
            <span className="absolute bottom-4 text-xs text-white/90">Clic fuera o Esc para cerrar</span>
          </div>,
          document.body,
        )}
    </>
  );
};

export default HoverCard;
