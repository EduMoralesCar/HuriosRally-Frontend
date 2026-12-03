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

  const newArrivals = products.slice(0, 4);
  const bestSellers =
    products.length >= 8 ? products.slice(-4) : products.slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <Hero />

        {/* Nuevos repuestos */}
        <section
          data-reveal
          className="max-w-6xl mx-auto px-4 sm:px-6 py-10"
        >
          <div className="flex items-baseline justify-between gap-3 mb-6">
            <h2 className="section-heading-bars text-xl sm:text-2xl font-bold italic text-[#f2f6fb]">
              Nuevos repuestos
            </h2>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d5dfeb] hover:text-white transition-colors duration-150 shrink-0"
            >
              Ver más
              <IconArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-3 h-80 flex flex-col justify-between"
                >
                  <div className="aspect-[5/3] w-full rounded-lg bg-[#131e2c]" />
                  <div className="space-y-2 pt-3">
                    <div className="h-4 w-3/4 rounded bg-[#131e2c]" />
                    <div className="h-3 w-1/2 rounded bg-[#131e2c]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-[#0e1621] border border-[#e5484d]/40 rounded-xl p-6 text-sm text-[#ff8a8a]">
              {error}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {newArrivals.map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Los más vendidos */}
        <section
          data-reveal
          className="max-w-6xl mx-auto px-4 sm:px-6 pb-12"
        >
          <div className="flex items-baseline justify-between gap-3 mb-6">
            <h2 className="section-heading-bars text-xl sm:text-2xl font-bold italic text-[#f2f6fb]">
              Los más vendidos
            </h2>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d5dfeb] hover:text-white transition-colors duration-150 shrink-0"
            >
              Ver más
              <IconArrowRight size={15} />
            </Link>
          </div>

          {!loading && !error && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {bestSellers.map((product) => (
                <ShopCard key={`top-${product.id}`} product={product} />
              ))}
            </div>
          )}
        </section>

        <BrandsCarousel />

        {/* Atención técnica WhatsApp 24/7 + Tienda Comas */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="bg-[#0e1621] border border-[#2a384a] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <span className="font-mono-num text-xs font-medium text-[#5fb0ff]">
                Atención técnica 24/7 · Comas, Lima
              </span>
              <h3 className="text-xl font-semibold text-[#f2f6fb]">
                ¿Necesitas verificar compatibilidad o cotizar por mayor?
              </h3>
              <p className="text-sm text-[#a9b8ca]">
                Nuestro canal de WhatsApp responde consultas de stock y precios al
                instante y puedes recoger tu compra en Av. 22 de Agosto 1012.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={buildWhatsAppUrl(
                  "Hola Hurios Rally, quiero consultar disponibilidad de un repuesto.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary h-10 px-5 text-sm inline-flex items-center gap-2"
              >
                Consultar por WhatsApp
                <IconArrowRight size={15} />
              </a>
              <Link
                to="/about"
                className="btn-outline-dark h-10 px-4 text-sm font-medium inline-flex items-center"
              >
                Conocer tienda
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
