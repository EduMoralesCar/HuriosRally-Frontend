import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

  const loadCategoryProducts = useCallback(async () => {
    if (!categoryName) return;
    try {
      setLoading(true);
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
      setError(err instanceof Error ? err.message : "Error al cargar productos");
    } finally {
      setLoading(false);
    }
  }, [categoryName]);

  useEffect(() => {
    if (!categoryName) {
      navigate("/products");
      return;
    }

    void loadCategoryProducts();
    window.addEventListener("hurios-realtime-updated", loadCategoryProducts);
    return () => {
      window.removeEventListener("hurios-realtime-updated", loadCategoryProducts);
    };
  }, [categoryName, navigate, loadCategoryProducts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="pb-6 border-b border-slate-200/80 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => navigate("/products")}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#27557a] hover:underline mb-3 cursor-pointer"
              >
                <IconArrowLeft size={15} />
                Volver al catálogo
              </button>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C1424]">
                {categoryName}
              </h1>
            </div>
            <span className="font-mono-num text-xs font-medium text-slate-600 bg-white border border-slate-200/80 px-3 py-1.5 rounded-lg self-start sm:self-auto">
              {products.length} {products.length === 1 ? "repuesto" : "repuestos"}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="bg-white border border-slate-200/80 rounded-xl p-4 h-72 flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] w-full rounded-lg bg-[#E3E8F6]" />
                  <div className="space-y-2 pt-3">
                    <div className="h-4 w-3/4 rounded bg-[#E3E8F6]" />
                    <div className="h-3 w-1/2 rounded bg-[#E3E8F6]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-[#DC2626]">
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#0C1424]">
                No hay repuestos registrados en esta categoría
              </p>
              <button
                type="button"
                onClick={() => navigate("/products")}
                className="h-9 px-4 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium cursor-pointer"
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
