import React from "react";
import { Link } from "react-router-dom";
import {
  IconArrowRight,
  IconCreditCard,
  IconHeadphones,
  IconShield,
  IconTruck,
} from "../ui/Icons";

const BENEFITS = [
  {
    icon: <IconShield size={18} />,
    label: "Productos garantizados",
  },
  {
    icon: <IconTruck size={18} />,
    label: "Envíos a todo el Perú",
  },
  {
    icon: <IconCreditCard size={18} />,
    label: "Pagos seguros",
  },
  {
    icon: <IconHeadphones size={18} />,
    label: "Asesoría personalizada",
  },
];

const Hero: React.FC = () => {
  return (
    <section className="relative bg-[#060b12]">
      {/* Escena principal Hero */}
      <div className="relative min-h-[24rem] lg:min-h-[29rem] overflow-hidden flex items-center">
        {/* Fotografía editorial de llanta deportiva a la derecha */}
        <div
          className="absolute inset-y-0 right-0 w-full md:w-[68%] lg:w-[62%] pointer-events-none select-none"
          style={{
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, black 34%, black 100%)",
            maskImage:
              "linear-gradient(90deg, transparent 0%, black 34%, black 100%)",
          }}
          aria-hidden="true"
        >
          <img
            src="/assets/imgs/hero_llanta.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-85 md:opacity-100"
          />
        </div>

        {/* Degradado lateral izquierdo para asegurar contraste de lectura */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#060b12] via-[#060b12]/80 to-transparent md:w-[58%] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="max-w-lg space-y-4">
            <p className="font-display italic font-bold uppercase text-xs tracking-[0.34em] text-[#d5dfeb]">
              <span className="text-[#0a7cff]">REP</span>UESTOS Y ACCESORIOS
            </p>

            <div className="inline-block border-b-4 border-[#0a7cff] pb-2">
              <h1 className="font-display italic font-black uppercase text-5xl sm:text-6xl lg:text-[4.4rem] leading-[0.88] tracking-tight text-[#f2f6fb]">
                HURIOS
                <span className="flex items-center gap-3 text-[#0a7cff]">
                  <span>RALLY</span>
                  <svg
                    width="54"
                    height="24"
                    viewBox="0 0 54 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <g transform="skewX(-18)">
                      <rect x="8" y="2" width="8" height="8" fill="#f2f6fb" />
                      <rect x="24" y="2" width="8" height="8" fill="#f2f6fb" />
                      <rect x="40" y="2" width="8" height="8" fill="#f2f6fb" />
                      <rect x="16" y="10" width="8" height="8" fill="#f2f6fb" />
                      <rect x="32" y="10" width="8" height="8" fill="#f2f6fb" />
                      <rect x="8" y="18" width="8" height="4" fill="#f2f6fb" />
                      <rect x="24" y="18" width="8" height="4" fill="#f2f6fb" />
                      <rect x="40" y="18" width="8" height="4" fill="#f2f6fb" />
                    </g>
                  </svg>
                </span>
              </h1>
            </div>

            <p className="text-base sm:text-lg text-[#d5dfeb] leading-relaxed max-w-xs">
              Calidad, rendimiento y respaldo para tu vehículo.
            </p>

            <div className="pt-2">
              <Link
                to="/products"
                className="btn-primary h-11 px-6 text-sm inline-flex items-center gap-2.5"
              >
                Ver productos
                <IconArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Barra horizontal de beneficios */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-4 pb-6 relative z-20">
        <div className="bg-[#09101a]/95 border border-[#2a384a] rounded-2xl lg:rounded-full shadow-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#2a384a]">
          {BENEFITS.map((item) => (
            <div
              key={item.label}
              className="px-5 py-3.5 flex items-center justify-center gap-3 text-sm font-medium text-[#d5dfeb]"
            >
              <span className="text-[#0a7cff] shrink-0">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
