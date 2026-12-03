import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas } from "../api/realtimeSync";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import {
  IconChevronLeft,
  IconChevronRight,
  IconDisc,
  IconDroplet,
  IconFilter,
  IconGrid,
  IconLayers,
  IconPackage,
  IconSearch,
  IconSliders,
  IconWrench,
  IconZap,
} from "../components/ui/Icons";

const CATEGORIES: Array<{ name: string; icon: React.ReactNode }> = [
  { name: "Motor", icon: <IconWrench size={15} /> },
  { name: "Neumáticos", icon: <IconDisc size={15} /> },
  { name: "Carrocería", icon: <IconLayers size={15} /> },
  { name: "Filtros", icon: <IconFilter size={15} /> },
  { name: "Suspensión", icon: <IconSliders size={15} /> },
  { name: "Frenos", icon: <IconDisc size={15} /> },
  { name: "Eléctrico", icon: <IconZap size={15} /> },
  { name: "Accesorios", icon: <IconPackage size={15} /> },
  { name: "Transmisión", icon: <IconWrench size={15} /> },
  { name: "Lubricantes", icon: <IconDroplet size={15} /> },
];

type SortOption = "name" | "price-asc" | "price-desc" | "rating-desc";
const PAGE_SIZE = 12;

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
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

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

  const catalogMaxPrice = useMemo(() => {
    if (products.length === 0) return 1000;
    const ceiling = Math.max(...products.map((p) => Number(p.price) || 0));
    return Math.max(100, Math.ceil(ceiling / 50) * 50);
  }, [products]);

  useEffect(() => {
    setMaxPrice((curr) => (curr >= 10000 ? catalogMaxPrice : curr));
  }, [catalogMaxPrice]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of CATEGORIES) {
      map[normalizeText(cat.name)] = 0;
    }
    for (const p of products) {
      const key = normalizeText(p.category);
      if (key) {
        map[key] = (map[key] || 0) + 1;
      }
    }
    return map;
  }, [products]);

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

    if (maxPrice < catalogMaxPrice) {
      list = list.filter((p) => p.price <= maxPrice);
    }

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
  }, [
    products,
    selectedCategory,
    searchQuery,
    minRating,
    maxPrice,
    catalogMaxPrice,
    sortBy,
    ratingsMap,
  ]);

  const filteredProductsRef = useRef(filteredProducts);
  useEffect(() => {
    filteredProductsRef.current = filteredProducts;
  }, [filteredProducts]);

  // Reiniciar a página 1 únicamente al cambiar filtros del usuario
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, minRating, maxPrice, sortBy]);

  // Posicionar en la página del producto resaltado cuando carguen los productos
  useEffect(() => {
    if (!highlightedProductId) return;
    const idx = filteredProductsRef.current.findIndex(
      (p) => p.id === highlightedProductId,
    );
    if (idx >= 0) {
      setCurrentPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
  }, [highlightedProductId, products.length]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedProducts = filteredProducts.slice(startIdx, startIdx + PAGE_SIZE);

  const visiblePages = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = Math.max(1, end - 4); i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [safePage, totalPages]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setMinRating(0);
    setMaxPrice(catalogMaxPrice);
    setSortBy("name");
    setCurrentPage(1);
    if (highlightedProductId || searchParams.has("q")) {
      setSearchParams({});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {/* Breadcrumb + Título */}
          <div className="mb-6 space-y-2">
            <nav
              className="text-xs text-[#7d8da1] flex items-center gap-1.5"
              aria-label="Ruta de navegación"
            >
              <Link to="/" className="hover:text-[#f2f6fb]">
                Inicio
              </Link>
              <span>/</span>
              <span className="text-[#d5dfeb]">Productos</span>
            </nav>
            <h1 className="section-heading-bars text-2xl sm:text-3xl font-bold italic text-[#f2f6fb]">
              Todos los productos
            </h1>
          </div>

          {/* Chips horizontales móvil/tablet */}
          <div className="lg:hidden space-y-3 mb-5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  selectedCategory === ""
                    ? "bg-[#0057d9] border-[#0a7cff] text-white"
                    : "bg-[#0e1621] border-[#2a384a] text-[#d5dfeb]"
                }`}
              >
                Todos ({products.length})
              </button>
              {CATEGORIES.map((cat) => {
                const active =
                  normalizeText(selectedCategory) === normalizeText(cat.name);
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(active ? "" : cat.name)
                    }
                    className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? "bg-[#0057d9] border-[#0a7cff] text-white"
                        : "bg-[#0e1621] border-[#2a384a] text-[#d5dfeb]"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="h-9 px-3 rounded-lg bg-[#0e1621] border border-[#2a384a] text-xs font-medium text-[#d5dfeb] inline-flex items-center gap-2 cursor-pointer"
            >
              <IconSliders size={14} className="text-[#5fb0ff]" />
              Precio y valoración
            </button>

            {mobileFiltersOpen && (
              <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                    Precio máximo:{" "}
                    <span className="font-mono-num text-[#5fb0ff]">
                      {maxPrice >= catalogMaxPrice
                        ? "sin límite"
                        : `S/ ${maxPrice}`}
                    </span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={catalogMaxPrice}
                    step={25}
                    value={Math.min(maxPrice, catalogMaxPrice)}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#0a7cff] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                    Valoración
                  </label>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg bg-[#0a121d] border border-[#2a384a] text-xs text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  >
                    <option value={0}>Todas</option>
                    <option value={4}>4 estrellas o más</option>
                    <option value={3}>3 estrellas o más</option>
                    <option value={5}>5 estrellas</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[15rem_1fr] gap-6 items-start">
            {/* Sidebar Desktop Sticky */}
            <aside className="hidden lg:block sticky top-24 space-y-4">
              {/* Panel Categorías */}
              <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-3 space-y-1">
                <h2 className="text-xs font-semibold text-[#f2f6fb] px-2.5 pt-1 pb-2">
                  Categorías
                </h2>
                <button
                  type="button"
                  aria-pressed={selectedCategory === ""}
                  onClick={() => setSelectedCategory("")}
                  className={`w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                    selectedCategory === ""
                      ? "bg-[#0057d9] text-white"
                      : "text-[#d5dfeb] hover:bg-[#0a7cff]/15"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span
                      className={
                        selectedCategory === ""
                          ? "text-white"
                          : "text-[#5fb0ff]"
                      }
                    >
                      <IconGrid size={15} />
                    </span>
                    <span>Todos</span>
                  </span>
                  <span className="font-mono-num text-[11px] opacity-85">
                    {products.length}
                  </span>
                </button>

                {CATEGORIES.map((cat) => {
                  const active =
                    normalizeText(selectedCategory) === normalizeText(cat.name);
                  const count = categoryCounts[normalizeText(cat.name)] || 0;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedCategory(active ? "" : cat.name)
                      }
                      className={`w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                        active
                          ? "bg-[#0057d9] text-white"
                          : "text-[#d5dfeb] hover:bg-[#0a7cff]/15"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className={active ? "text-white" : "text-[#5fb0ff]"}
                        >
                          {cat.icon}
                        </span>
                        <span>{cat.name}</span>
                      </span>
                      <span className="font-mono-num text-[11px] opacity-85">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Panel Precio y valoración */}
              <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#d5dfeb]">
                      Precio máximo:
                    </span>
                    <span className="font-mono-num text-[#5fb0ff]">
                      {maxPrice >= catalogMaxPrice
                        ? "sin límite"
                        : `S/ ${maxPrice}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={catalogMaxPrice}
                    step={25}
                    value={Math.min(maxPrice, catalogMaxPrice)}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#0a7cff] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                    Valoración
                  </label>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg bg-[#0a121d] border border-[#2a384a] text-xs text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  >
                    <option value={0}>Todas</option>
                    <option value={4}>4 estrellas o más</option>
                    <option value={3}>3 estrellas o más</option>
                    <option value={5}>5 estrellas</option>
                  </select>
                </div>
              </div>
            </aside>

            {/* Contenido Principal */}
            <div className="space-y-4 min-w-0">
              {/* Buscador + Orden */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <IconSearch
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7d8da1]"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre o descripción"
                    className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#0a121d] border border-[#2a384a] text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                  />
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-10 px-3 rounded-lg bg-[#0e1621] border border-[#2a384a] text-xs font-medium text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  aria-label="Ordenar productos"
                >
                  <option value="name">Nombre (A-Z)</option>
                  <option value="rating-desc">Mejor valorados</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-xs text-[#a9b8ca]">
                <span className="font-mono-num">
                  {filteredProducts.length === 0
                    ? "0 productos"
                    : `${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredProducts.length)} de ${filteredProducts.length} productos`}
                </span>
                {(selectedCategory ||
                  searchQuery.trim() ||
                  minRating > 0 ||
                  maxPrice < catalogMaxPrice) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-medium text-[#5fb0ff] hover:underline cursor-pointer"
                  >
                    Restablecer filtros
                  </button>
                )}
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {[1, 2, 3, 4, 5, 6].map((skeleton) => (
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
              ) : filteredProducts.length === 0 ? (
                <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-semibold text-[#f2f6fb]">
                    No se encontraron productos con los filtros aplicados
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="btn-primary h-9 px-4 text-xs cursor-pointer"
                  >
                    Restablecer filtros
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {pagedProducts.map((product) => (
                      <ShopCard
                        key={product.id}
                        product={product}
                        autoOpen={highlightedProductId === product.id}
                        onRatingLoaded={handleRatingLoaded}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <nav
                      className="pt-4 flex items-center justify-center gap-1.5"
                      aria-label="Paginación de catálogo"
                    >
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="h-9 w-9 rounded-lg bg-[#0e1621] border border-[#2a384a] hover:border-[#0a7cff] text-[#d5dfeb] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        aria-label="Página anterior"
                      >
                        <IconChevronLeft size={15} />
                      </button>

                      {visiblePages.map((page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`h-9 min-w-9 px-2.5 rounded-lg border font-mono-num text-xs font-medium cursor-pointer transition-colors duration-150 ${
                            safePage === page
                              ? "bg-[#0057d9] border-[#0a7cff] text-white"
                              : "bg-[#0e1621] border-[#2a384a] hover:border-[#0a7cff] text-[#d5dfeb]"
                          }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        className="h-9 w-9 rounded-lg bg-[#0e1621] border border-[#2a384a] hover:border-[#0a7cff] text-[#d5dfeb] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        aria-label="Página siguiente"
                      >
                        <IconChevronRight size={15} />
                      </button>
                    </nav>
                  )}
                </>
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
