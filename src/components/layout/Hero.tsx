import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight, IconChevronLeft, IconChevronRight } from "../ui/Icons";

const slides = [
  {
    src: "/assets/imgs/banner1.jpg",
    tag: "Almacén Comas",
    caption: "Repuestos de motor y transmisión para Bajaj Torito y TVS King",
  },
  {
    src: "/assets/imgs/banner2.jpg",
    tag: "Stock verificado",
    caption: "Lubricantes, neumáticos y sistemas de freno con garantía de tienda",
  },
  {
    src: "/assets/imgs/banner3.jpg",
    tag: "Despacho diario",
    caption: "Envíos en Lima Norte y atención técnica por WhatsApp 24/7",
  },
];

const Hero: React.FC = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const current = slides[activeSlide];

  return (
    <section className="bg-[#F6F7F9] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Columna editorial izquierda */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-700">
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
              <span className="font-mono-num">Comas, Lima</span>
              <span className="text-slate-300">|</span>
              <span>Bajaj Torito, TVS King y motos lineales</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-slate-900 leading-[1.12]">
                Repuestos originales para mototaxi y moto lineal
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Catálogo técnico con stock verificado en tienda, comprobante electrónico inmediato y
                soporte mecánico por WhatsApp en Lima Norte.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/products"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98]"
              >
                Ver catálogo
                <IconArrowRight size={16} />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center h-11 px-5 rounded-lg bg-white border border-slate-300 hover:bg-[#EEF1F5] text-slate-800 text-sm font-medium transition-colors duration-150"
              >
                Conocer Hurios Rally
              </Link>
            </div>

            <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E4068]" />
                <span className="font-mono-num text-slate-800 font-medium">10 líneas</span>
                <span>de repuestos</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                <span>Bot WhatsApp</span>
                <span className="font-mono-num text-slate-800 font-medium">+51 937 395 986</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                <span>Av. 22 de Agosto 1012</span>
              </div>
            </div>
          </div>

          {/* Galería fotográfica derecha */}
          <div
            className="lg:col-span-6"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="bg-white border border-slate-200/80 rounded-xl p-2">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#EEF1F5]">
                {slides.map((slide, idx) => (
                  <img
                    key={slide.src}
                    src={slide.src}
                    alt={slide.caption}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                      idx === activeSlide ? "opacity-100" : "opacity-0 pointer-events-none"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                      0{activeSlide + 1} / 0{slides.length}
                    </span>
                    <span className="text-xs font-medium text-slate-800 truncate">
                      {current.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{current.caption}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF1F5] text-slate-700 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    aria-label="Imagen anterior"
                  >
                    <IconChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-[#EEF1F5] text-slate-700 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    aria-label="Imagen siguiente"
                  >
                    <IconChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
