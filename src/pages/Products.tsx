import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas } from "../api/realtimeSync";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { IconSearch } from "../components/ui/Icons";

const CATEGORIES = [
  "Motor",
  "Neumáticos",
  "Carrocería",
  "Filtros",
  "Suspensión",
  "Frenos",
  "Eléctrico",
  "Accesorios",
  "Transmisión",
  "Lubricantes",
];

type SortOption = "name" | "price-asc" | "price-desc" | "rating-desc";

function normalizeText(value?: string) {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightParam =
    searchParams.get("highlight") || searchParams.get("productId");
  const highlightedProductId = highlightParam ? Number(highlightParam) : null;
  const initialQuery = searchParams.get("q") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [ratingsMap, setRatingsMap] = useState<
    Record<number, { avg: number; total: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [sortBy, setSortBy] = useState<SortOption>("name");

  const handleRatingLoaded = useCallback(
    (productId: number, avg: number, total: number) => {
      setRatingsMap((prev) => {
        const existing = prev[productId];
        if (existing && existing.avg === avg && existing.total === total) {
          return prev;
        }
        return { ...prev, [productId]: { avg, total } };
      });
    },
    [],
  );

  const fetchCatalog = useCallback(async () => {
    try {
      const data = await getAllProducts();
      const deltas = getLocalStockDeltas();
      setProducts(
        data.map((p) => ({
          ...p,
          stock: deltas[p.id] !== undefined ? deltas[p.id] : p.stock,
        })),
      );
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar el catálogo",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
    window.addEventListener("hurios-realtime-updated", fetchCatalog);
    return () => {
      window.removeEventListener("hurios-realtime-updated", fetchCatalog);
    };
  }, [fetchCatalog]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory) {
      const target = normalizeText(selectedCategory);
      list = list.filter((p) => normalizeText(p.category) === target);
    }

    if (searchQuery.trim()) {
      const q = normalizeText(searchQuery);
      list = list.filter(
        (p) =>
          normalizeText(p.name).includes(q) ||
          normalizeText(p.description).includes(q) ||
          normalizeText(p.category).includes(q),
      );
    }

    if (minRating > 0) {
      list = list.filter((p) => (ratingsMap[p.id]?.avg || 0) >= minRating);
    }

    list = list.filter((p) => p.price <= maxPrice);

    if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name, "es"));
    } else if (sortBy === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating-desc") {
      list.sort((a, b) => {
        const rA = ratingsMap[a.id]?.avg || 0;
        const rB = ratingsMap[b.id]?.avg || 0;
        if (rB !== rA) return rB - rA;
        return (ratingsMap[b.id]?.total || 0) - (ratingsMap[a.id]?.total || 0);
      });
    }

    return list;
  }, [products, selectedCategory, searchQuery, minRating, maxPrice, sortBy, ratingsMap]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setMinRating(0);
    setMaxPrice(10000);
    setSortBy("name");
    if (highlightedProductId || searchParams.has("q")) {
      setSearchParams({});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C1424]">
                Catálogo de productos
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Repuestos originales y alternativos para Bajaj Torito, TVS King y motos lineales
              </p>
            </div>
            <span className="font-mono-num text-xs font-medium text-[#27557a] bg-white border border-slate-200/80 px-3 py-1.5 rounded-lg self-start sm:self-auto">
              {filteredProducts.length} de {products.length} productos
            </span>
          </div>

          {/* Barra superior de 6 columnas estilo FullStack */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Buscar
                </label>
                <div className="relative">
                  <IconSearch
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre o descripción"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-[#0C1424] placeholder:text-slate-400 outline-none focus:border-[#27557a] focus:ring-2 focus:ring-[#27557a]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Categoría
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                >
                  <option value="">Todas</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ordenar por
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                >
                  <option value="name">Nombre (A-Z)</option>
                  <option value="rating-desc">Mejor valorados</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Valoración mínima
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0C1424] outline-none focus:border-[#27557a]"
                >
                  <option value={0}>Todas</option>
                  <option value={4}>4 estrellas o más</option>
                  <option value={3}>3 estrellas o más</option>
                  <option value={5}>5 estrellas</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Precio máx:{" "}
                  <span className="font-mono-num text-[#27557a]">
                    S/ {maxPrice}
                  </span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={10000}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#27557a] h-10 cursor-pointer"
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-num text-slate-600">
                Mostrando {filteredProducts.length} de {products.length} repuestos
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-medium text-[#27557a] hover:underline cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          </section>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((skeleton) => (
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
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#0C1424]">
                No se encontraron productos con los filtros aplicados
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-4 rounded-lg bg-[#27557a] hover:bg-[#1e4361] text-white text-xs font-medium cursor-pointer"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredProducts.map((product) => (
                <ShopCard
                  key={product.id}
                  product={product}
                  autoOpen={highlightedProductId === product.id}
                  onRatingLoaded={handleRatingLoaded}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Products;
