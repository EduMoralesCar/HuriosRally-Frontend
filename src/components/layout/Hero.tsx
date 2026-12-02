import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
} from "../ui/Icons";

const slides = [
  {
    src: "/assets/imgs/banner1.jpg",
    tag: "Almacén Comas",
    caption: "Repuestos de motor, embrague y transmisión para Bajaj Torito y TVS King",
  },
  {
    src: "/assets/imgs/banner2.jpg",
    tag: "Stock verificado",
    caption: "Lubricantes, neumáticos y sistemas de freno con garantía de tienda",
  },
  {
    src: "/assets/imgs/banner3.jpg",
    tag: "Despacho en el día",
    caption: "Envíos en Lima Norte y asesoría técnica por WhatsApp 24/7",
  },
];

const Hero: React.FC = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused]);

  const current = slides[activeSlide];

  return (
    <section
      className="relative w-full h-[38vh] min-h-[290px] md:h-[44vh] lg:h-[48vh] overflow-hidden bg-[#0C1424]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Capas panorámicas con transición suave */}
      <div className="absolute inset-0">
        {slides.map((slide, idx) => (
          <div
            key={slide.src}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${
              idx === activeSlide ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            style={{ backgroundImage: `url(${slide.src})` }}
            aria-hidden
          />
        ))}
      </div>

      {/* Superposición sobria en azul oscuro corporativo */}
      <div className="absolute inset-0 bg-[#0C1424]/55 z-[5]" aria-hidden />

      {/* Contenido editorial centrado */}
      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-medium mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
          Comas, Lima · {current.tag}
        </span>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white">
          HURIOS RALLY
        </h1>

        <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-white/90 leading-relaxed">
          {current.caption}. Stock en tiempo real y atención directa por WhatsApp{" "}
          <span className="font-mono-num">+51 937 395 986</span>.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/products"
            className="h-10 px-5 rounded-lg bg-white hover:bg-[#F3F9FF] text-[#27557a] text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-150"
          >
            Ver catálogo
            <IconArrowRight size={15} />
          </Link>
          <Link
            to="/about"
            className="h-10 px-5 rounded-lg bg-[#223150]/80 hover:bg-[#223150] border border-white/40 text-white text-sm font-medium inline-flex items-center transition-colors duration-150"
          >
            Conocer tienda
          </Link>
        </div>
      </div>

      {/* Controles discretos en esquina inferior derecha */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 bg-[#0C1424]/75 border border-white/20 rounded-lg px-2 py-1 text-white">
        <span className="font-mono-num text-[11px] px-1.5 text-white/90">
          0{activeSlide + 1} / 0{slides.length}
        </span>
        <button
          type="button"
          onClick={() =>
            setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
          }
          className="w-7 h-7 rounded hover:bg-white/15 flex items-center justify-center cursor-pointer"
          aria-label="Banner anterior"
        >
          <IconChevronLeft size={15} />
        </button>
        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
          className="w-7 h-7 rounded hover:bg-white/15 flex items-center justify-center cursor-pointer"
          aria-label="Banner siguiente"
        >
          <IconChevronRight size={15} />
        </button>
      </div>
    </section>
  );
};

export default Hero;
