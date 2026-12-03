import DesignIcon from "../components/ui/DesignIcon";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Hero from "../components/layout/Hero";
import BrandsCarousel from "../components/product/BrandsCarousel";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Footer from "../components/layout/Footer";

import { getAllProducts } from "../api/products";

const shortcuts = [
  { id: 4, name: "Filtros", icon: "filter_alt" },
  { id: 10, name: "Lubricantes", icon: "oil_barrel" },
  { id: 9, name: "Transmisión", icon: "settings" },
  { id: 2, name: "Neumáticos", icon: "tire_repair" },
  { id: 7, name: "Eléctrico", icon: "battery_charging_full" },
  { id: 8, name: "Accesorios", icon: "two_wheeler" },
];

const Home: React.FC = () => {


  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getAllProducts();
        setProducts(data);
      } catch (err: any) {
        setError(err.message || "Error al cargar productos");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="hr-ui hr-home flex-grow">
        <Hero />
        <section id="categorias" className="hr-container hr-categories" aria-label="Categorías de repuestos">
          {shortcuts.map(({id, name, icon}) => <Link key={id} to={`/category/${id}`} className="hr-category-link"><DesignIcon name={icon} /><span>{name}</span></Link>)}
        </section>

        {/* Sección: Nuevos repuestos - Pegada al banner pero sin subir encima */}
        <section
          className="hr-container hr-home-section"
        >
          <div className="hr-section-head"><h2>Nuevos repuestos</h2><Link to="/products">Ver más productos <span aria-hidden="true">→</span></Link></div>
          
          {loading ? (
            <div className="text-center py-10 text-gray-500">Cargando productos...</div>
          ) : error ? (
            <div className="text-center text-red-600 py-10">{error}</div>
          ) : (
            <div className="hr-product-grid hr-home-grid">
              {products.slice(0, 4).map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Marcas (slider) - Reducimos el padding para que todo esté más compacto */}
        <div className="hr-container hr-brands-wrap">
          <BrandsCarousel />
        </div>

        {/* Sección: Los más vendidos */}
        <section
          className="hr-container hr-home-section"
        >
          <div className="hr-section-head"><h2>Los más vendidos</h2><Link to="/products">Ver catálogo <span aria-hidden="true">→</span></Link></div>
          
          {loading ? (
            <div className="text-center py-10 text-gray-500">Cargando productos...</div>
          ) : error ? (
            <div className="text-center text-red-600 py-10">{error}</div>
          ) : (
            <div className="hr-product-grid hr-home-grid">
              {products.slice(-4).map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;