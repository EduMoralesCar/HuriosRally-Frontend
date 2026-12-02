import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas } from "../api/realtimeSync";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { IconSearch, IconSliders, IconStar, IconX } from "../components/ui/Icons";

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
  const highlightParam = searchParams.get("highlight") || searchParams.get("productId");
  const highlightedProductId = highlightParam ? Number(highlightParam) : null;
  const initialQuery = searchParams.get("q") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [ratingsMap, setRatingsMap] = useState<Record<number, { avg: number; total: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleRatingLoaded = useCallback((productId: number, avg: number, total: number) => {
    setRatingsMap((prev) => {
      const existing = prev[productId];
      if (existing && existing.avg === avg && existing.total === total) return prev;
      return { ...prev, [productId]: { avg, total } };
    });
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const data = await getAllProducts();
      const deltas = getLocalStockDeltas();
      const merged = data.map((p) => ({
        ...p,
        stock: deltas[p.id] !== undefined ? deltas[p.id] : p.stock,
      }));
      setProducts(merged);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar el catálogo");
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

    list = list.filter((p) => p.price >= priceRange[0] && p.price <= priceRange[1]);

    if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name, "es"));
    } else if (sortBy === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating-desc") {
      list.sort((a, b) => (ratingsMap[b.id]?.avg || 0) - (ratingsMap[a.id]?.avg || 0));
    }

    return list;
  }, [products, selectedCategory, searchQuery, minRating, priceRange, sortBy, ratingsMap]);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setMinRating(0);
    setPriceRange([0, 10000]);
    setSortBy("name");
    if (highlightedProductId || searchParams.has("q")) {
      setSearchParams({});
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(selectedCategory) ||
    minRating > 0 ||
    priceRange[0] > 0 ||
    priceRange[1] < 10000;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Encabezado */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/80 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                Catálogo de repuestos
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Stock actualizado para mototaxis Bajaj Torito, TVS King y motocicletas lineales
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono-num text-xs font-medium text-slate-600 bg-white border border-slate-200/80 px-3 py-1.5 rounded-lg">
                {filteredProducts.length} resultados
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="lg:hidden h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <IconSliders size={14} />
                Filtros
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Sidebar de filtros */}
            <aside
              className={`w-full lg:w-72 shrink-0 bg-white border border-slate-200/80 rounded-xl p-5 space-y-5 lg:sticky lg:top-20 ${
                mobileFiltersOpen ? "block" : "hidden lg:block"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Filtros</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-medium text-[#1E4068] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <IconX size={13} />
                    Limpiar
                  </button>
                )}
              </div>

              {/* Buscador */}
              <div>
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
                    placeholder="Buscar repuesto"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1E4068] focus:ring-2 focus:ring-[#1E4068]/15"
                  />
                </div>
              </div>

              {/* Orden */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ordenar por
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-[#1E4068]"
                >
                  <option value="name">Nombre (A-Z)</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                  <option value="rating-desc">Mejor valorados</option>
                </select>
              </div>

              {/* Categorías */}
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Categoría
                </span>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("")}
                    className={`w-full h-8 px-2.5 rounded-lg text-left text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      selectedCategory === ""
                        ? "bg-[#EDF3FA] text-[#1E4068]"
                        : "text-slate-700 hover:bg-[#F6F7F9]"
                    }`}
                  >
                    Todas las categorías
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`w-full h-8 px-2.5 rounded-lg text-left text-xs font-medium transition-colors duration-150 cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-[#EDF3FA] text-[#1E4068]"
                          : "text-slate-700 hover:bg-[#F6F7F9]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Valoración mínima */}
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Valoración mínima
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[0, 4, 3, 2].map((stars) => (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => setMinRating(stars)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors duration-150 cursor-pointer ${
                        minRating === stars
                          ? "border-[#1E4068] bg-[#EDF3FA] text-[#1E4068]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-[#F6F7F9]"
                      }`}
                    >
                      {stars === 0 ? (
                        "Todas"
                      ) : (
                        <>
                          <IconStar size={12} filled className="text-[#D97706]" />
                          <span className="font-mono-num">{stars}.0+</span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rango de precios */}
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Rango de precio (S/)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={priceRange[0]}
                    onChange={(e) =>
                      setPriceRange([Math.max(0, Number(e.target.value) || 0), priceRange[1]])
                    }
                    placeholder="Mínimo"
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono-num text-xs text-slate-900 outline-none focus:border-[#1E4068]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={priceRange[1]}
                    onChange={(e) =>
                      setPriceRange([priceRange[0], Math.max(0, Number(e.target.value) || 10000)])
                    }
                    placeholder="Máximo"
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 font-mono-num text-xs text-slate-900 outline-none focus:border-[#1E4068]"
                  />
                </div>
              </div>
            </aside>

            {/* Grilla principal */}
            <div className="flex-1 w-full">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div
                      key={item}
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
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white border border-slate-200/80 rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-semibold text-slate-900">
                    No se encontraron repuestos con esos filtros
                  </p>
                  <p className="text-sm text-slate-600">
                    Prueba limpiando la búsqueda o seleccionando otra categoría.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 px-4 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium cursor-pointer"
                  >
                    Restablecer filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Products;
