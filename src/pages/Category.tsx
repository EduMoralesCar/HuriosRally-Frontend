import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas } from "../api/realtimeSync";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { IconArrowLeft } from "../components/ui/Icons";

const CATEGORIES: Record<string, string> = {
  "1": "Motor",
  "2": "Neumáticos",
  "3": "Carrocería",
  "4": "Filtros",
  "5": "Suspensión",
  "6": "Frenos",
  "7": "Eléctrico",
  "8": "Accesorios",
  "9": "Transmisión",
  "10": "Lubricantes",
};

function normalizeCategory(value?: string) {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function Category() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const categoryName = categoryId ? CATEGORIES[categoryId] : undefined;

  const loadCategoryProducts = useCallback(
    async (silent = false) => {
      if (!categoryName) return;
      try {
        if (!silent) {
          setLoading(true);
        }
        const allProducts = await getAllProducts();
        const deltas = getLocalStockDeltas();
        const target = normalizeCategory(categoryName);
        const filtered = allProducts
          .filter((p) => normalizeCategory(p.category) === target)
          .map((p) => ({
            ...p,
            stock: deltas[p.id] !== undefined ? deltas[p.id] : p.stock,
          }));
        setProducts(filtered);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : "Error al cargar productos",
          );
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [categoryName],
  );

  useEffect(() => {
    if (!categoryName) {
      navigate("/products");
      return;
    }

    void loadCategoryProducts(false);
    const onRealtime = () => void loadCategoryProducts(true);
    window.addEventListener("hurios-realtime-updated", onRealtime);
    return () => {
      window.removeEventListener("hurios-realtime-updated", onRealtime);
    };
  }, [categoryName, navigate, loadCategoryProducts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="pb-6 border-b border-white/[0.08] mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-2.5">
              <div className="flex items-center gap-2 text-xs text-[#7d8da1]">
                <Link to="/" className="hover:text-[#f2f6fb]">
                  Inicio
                </Link>
                <span>/</span>
                <Link to="/products" className="hover:text-[#f2f6fb]">
                  Productos
                </Link>
                <span>/</span>
                <span className="text-[#d5dfeb]">{categoryName}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate("/products")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5fb0ff] hover:underline cursor-pointer"
              >
                <IconArrowLeft size={14} />
                Volver al catálogo
              </button>
              <h1 className="section-heading-bars text-2xl sm:text-3xl font-bold italic text-[#f2f6fb]">
                {categoryName}
              </h1>
            </div>
            <span className="font-mono-num text-xs font-medium text-[#d5dfeb] bg-[#0e1621] border border-[#2a384a] px-3 py-1.5 rounded-lg self-start sm:self-auto">
              {products.length} {products.length === 1 ? "repuesto" : "repuestos"}
            </span>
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
          ) : products.length === 0 ? (
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#f2f6fb]">
                No hay repuestos registrados en esta categoría
              </p>
              <button
                type="button"
                onClick={() => navigate("/products")}
                className="btn-primary h-9 px-4 text-xs cursor-pointer"
              >
                Explorar catálogo completo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((product) => (
                <ShopCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Category;
