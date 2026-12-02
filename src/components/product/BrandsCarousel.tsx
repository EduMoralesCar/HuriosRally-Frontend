import React, { useEffect, useRef } from "react";

const logos = [
  "/assets/imgs/marca1.webp",
  "/assets/imgs/marca2.webp",
  "/assets/imgs/marca3.webp",
  "/assets/imgs/marca4.webp",
  "/assets/imgs/marca5.webp",
  "/assets/imgs/marca6.webp",
  "/assets/imgs/marca7.webp",
  "/assets/imgs/marca8.webp",
  "/assets/imgs/marca9.webp",
  "/assets/imgs/marca10.webp",
  "/assets/imgs/marca11.webp",
  "/assets/imgs/marca12.webp",
  "/assets/imgs/marca13.webp",
  "/assets/imgs/marca14.webp",
  "/assets/imgs/marca15.webp",
  "/assets/imgs/marca16.webp",
  "/assets/imgs/marca17.webp",
  "/assets/imgs/marca18.webp",
  "/assets/imgs/marca19.webp",
  "/assets/imgs/marca20.webp",
];

const BrandsCarousel: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const speed = 0.45;

    const step = () => {
      if (!el || pausedRef.current) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }
      el.scrollLeft += speed;
      if (el.scrollLeft >= el.scrollWidth / 2) {
        el.scrollLeft = 0;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section className="py-10 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#0C1424]">
              Marcas compatibles y fabricantes
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Línea de repuestos originales y alternativos certificados para transporte ligero
            </p>
          </div>
          <span className="font-mono-num text-xs text-slate-500 shrink-0">
            20 marcas en catálogo
          </span>
        </div>

        <div
          ref={containerRef}
          className="flex gap-4 overflow-hidden no-scrollbar"
          onMouseEnter={() => {
            pausedRef.current = true;
          }}
          onMouseLeave={() => {
            pausedRef.current = false;
          }}
          aria-label="Carrusel de marcas asociadas"
        >
          {[...logos, ...logos].map((src, idx) => (
            <div
              key={`${src}-${idx}`}
              className="flex-shrink-0 w-40 h-16 bg-[#F3F9FF] border border-slate-200/80 rounded-lg flex items-center justify-center px-4"
            >
              <img
                src={src}
                alt={`Marca asociada ${(idx % logos.length) + 1}`}
                className="max-h-10 w-auto object-contain"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BrandsCarousel;
