import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Hero from "../components/layout/Hero";
import BrandsCarousel from "../components/product/BrandsCarousel";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Footer from "../components/layout/Footer";
import useReveal from "../hooks/useReveal";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas } from "../api/realtimeSync";
import { buildWhatsAppUrl } from "../config/whatsapp";
import { IconArrowRight } from "../components/ui/Icons";

const QUICK_CATEGORIES = [
  { id: 1, name: "Motor" },
  { id: 6, name: "Frenos" },
  { id: 7, name: "Eléctrico" },
  { id: 9, name: "Transmisión" },
  { id: 10, name: "Lubricantes" },
  { id: 2, name: "Neumáticos" },
  { id: 4, name: "Filtros" },
  { id: 5, name: "Suspensión" },
];

export const Home: React.FC = () => {
  useReveal();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = async () => {
    try {
      const data = await getAllProducts();
      const deltas = getLocalStockDeltas();
      const merged = data.map((item) => ({
        ...item,
        stock: deltas[item.id] !== undefined ? deltas[item.id] : item.stock,
      }));
      setProducts(merged);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar productos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
    window.addEventListener("hurios-realtime-updated", loadProducts);
    return () => {
      window.removeEventListener("hurios-realtime-updated", loadProducts);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      <Navbar />

      <main className="flex-1">
        <Hero />

        {/* Nuevos repuestos */}
        <section
          data-reveal
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Ingresos recientes al catálogo
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Repuestos disponibles para entrega inmediata en Comas
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E4068] hover:underline shrink-0"
            >
              Explorar todo el catálogo
              <IconArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="bg-white border border-slate-200/80 rounded-xl p-4 h-72 flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] w-full rounded-lg bg-[#EEF1F5]" />
                  <div className="space-y-2 pt-3">
                    <div className="h-4 w-3/4 rounded bg-[#EEF1F5]" />
                    <div className="h-3 w-1/2 rounded bg-[#EEF1F5]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-[#DC2626]">
              {error}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.slice(0, 4).map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Navegación rápida por categorías */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="bg-white border border-slate-200/80 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Buscar por sistema del vehículo
              </h2>
              <Link
                to="/products"
                className="text-xs font-medium text-[#1E4068] hover:underline"
              >
                Ver las 10 categorías
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {QUICK_CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.id}`}
                  className="h-10 px-3 rounded-lg bg-[#F6F7F9] hover:bg-[#EDF3FA] border border-slate-200/80 hover:border-[#1E4068]/30 text-xs font-medium text-slate-800 hover:text-[#1E4068] flex items-center justify-between transition-colors duration-150"
                >
                  <span className="truncate">{cat.name}</span>
                  <IconArrowRight size={13} className="shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <BrandsCarousel />

        {/* Más solicitados */}
        <section
          data-reveal
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Los más solicitados en taller
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Componentes de mayor rotación semanal
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E4068] hover:underline shrink-0"
            >
              Ver catálogo completo
              <IconArrowRight size={15} />
            </Link>
          </div>

          {!loading && !error && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.slice(-4).map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Bloque de atención directa Comas + Bot */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <span className="font-mono-num text-xs font-medium text-[#1E4068]">
                Atención asistida 24/7 · RUC 20492248933
              </span>
              <h3 className="text-xl font-semibold text-slate-900">
                ¿Necesitas verificar compatibilidad o cotizar por mayor?
              </h3>
              <p className="text-sm text-slate-600">
                Nuestro asistente en WhatsApp consulta stock y precios al instante fuera de horario,
                y puedes recoger tu pedido en Av. 22 de Agosto 1012, Comas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={buildWhatsAppUrl(
                  "Hola Hurios Rally, quiero consultar disponibilidad de un repuesto.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-5 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150"
              >
                Consultar por WhatsApp
                <IconArrowRight size={15} />
              </a>
              <Link
                to="/about"
                className="h-10 px-4 rounded-lg bg-[#EEF1F5] hover:bg-slate-200/80 text-slate-800 text-sm font-medium inline-flex items-center transition-colors duration-150"
              >
                Ubicación y horarios
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
