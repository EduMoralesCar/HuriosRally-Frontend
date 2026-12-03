import DesignIcon from "../components/ui/DesignIcon";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getAllProducts } from "../api/products";
import { getLocalStockDeltas, getProductRatingStats, syncRealtimeFromBackend } from "../api/realtimeSync";
import ShopCard, { type Product } from "../components/product/ShopCard";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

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

type SortOption = "name" | "price-asc" | "price-desc" | "rating-desc" | "reviews-desc";

const PAGE_SIZE = 12;

export default function Products({ categoryName }: { categoryName?: string } = {}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const productIdParam = searchParams.get("productId");

  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(categoryName || "");
  const [priceLimit, setPriceLimit] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>(categoryName ? "rating-desc" : "name");
  const [onlyTopRated, setOnlyTopRated] = useState<boolean>(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [page, setPage] = useState(1);
  const [reviewTick, setReviewTick] = useState<number>(0);

  const maxPrice = Math.max(10000, ...products.map((p) => Math.ceil((Number(p.price) || 0) / 50) * 50));
  const activePrice = priceLimit === null ? maxPrice : Math.min(priceLimit, maxPrice);

  const loadProducts = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await getAllProducts();
      setProducts(data);
      setError(null);
    } catch (err: any) {
      if (!silent) setError(err.message || "Error al cargar productos");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
    syncRealtimeFromBackend();

    const handleRealtimeUpdate = () => {
      setReviewTick((t) => t + 1);
      loadProducts(true);
    };

    window.addEventListener("hurios-realtime-updated", handleRealtimeUpdate);
    window.addEventListener("storage", handleRealtimeUpdate);
    return () => {
      window.removeEventListener("hurios-realtime-updated", handleRealtimeUpdate);
      window.removeEventListener("storage", handleRealtimeUpdate);
    };
  }, [loadProducts]);

  useEffect(() => {
    let filtered = [...products];

    if (selectedCategory) {
      filtered = filtered.filter(
        (p) => (p.category || "").toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    filtered = filtered.filter(
      (p) => p.price >= 0 && p.price <= activePrice
    );

    if (onlyInStock) {
      const live = getLocalStockDeltas();
      filtered = filtered.filter((p) => (live[p.id] ?? p.stock ?? 0) > 0);
    }

    if (onlyTopRated) {
      filtered = filtered.filter(
        (p) => getProductRatingStats(p.id, p.name).average >= 4.5
      );
    }

    if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating-desc") {
      filtered.sort((a, b) => {
        const rA = getProductRatingStats(a.id, a.name);
        const rB = getProductRatingStats(b.id, b.name);
        if (rB.average !== rA.average) return rB.average - rA.average;
        return rB.count - rA.count;
      });
    } else if (sortBy === "reviews-desc") {
      filtered.sort((a, b) => {
        const rA = getProductRatingStats(a.id, a.name);
        const rB = getProductRatingStats(b.id, b.name);
        return rB.count - rA.count;
      });
    }

    setFilteredProducts(filtered);
  }, [products, searchQuery, selectedCategory, activePrice, sortBy, onlyTopRated, onlyInStock, reviewTick]);

  useEffect(() => { setPage(1); }, [searchQuery, selectedCategory, activePrice, sortBy, onlyTopRated, onlyInStock]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const focusedIndex = productIdParam ? filteredProducts.findIndex((p) => p.id === Number(productIdParam)) : -1;
  const currentPage = focusedIndex >= 0 ? Math.floor(focusedIndex / PAGE_SIZE) + 1 : Math.min(page, pageCount);
  const visibleProducts = filteredProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageNumbers = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, pageCount])].filter((n) => n >= 1 && n <= pageCount).sort((a,b) => a-b);

  // Si viene productId desde una notificación, hacer scroll suave al producto
  useEffect(() => {
    if (!productIdParam || products.length === 0) return;
    const el = document.getElementById(`product-card-${productIdParam}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [productIdParam, filteredProducts.length, currentPage]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory(categoryName || "");
    setPriceLimit(null);
    setSortBy(categoryName ? "rating-desc" : "name");
    setOnlyTopRated(false);
    setOnlyInStock(false);
    setPage(1);
    if (productIdParam) {
      searchParams.delete("productId");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const clearFocusedProduct = () => {
    setPage(currentPage);
    if (productIdParam) {
      searchParams.delete("productId");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const changeCategory = (category: string) => {
    if (categoryName) {
      navigate(category ? `/category/${CATEGORIES.indexOf(category)+1}` : "/products");
    } else {
      setSelectedCategory(category);
    }
  };
  const goToPage = (next: number) => {
    clearFocusedProduct();
    setPage(next);
    document.getElementById("catalog-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="hr-ui hr-catalog flex-grow">
        <header className="hr-page-banner">
          <div className="hr-container">
            <div className="hr-breadcrumb"><Link to="/">Inicio</Link><span>/</span>{categoryName ? <><Link to="/products">Productos</Link><span>/</span>{categoryName}</> : "Productos"}</div>
            <h1>{categoryName || "Catálogo de Productos"}</h1>
            <p>Explora repuestos originales con stock actualizado en tiempo real y valoraciones de clientes.</p>
          </div>
        </header>
        <div className="hr-container hr-catalog-layout">
          <aside className="hr-filters" aria-label="Filtros de productos">
            <div className="hr-filter-heading"><DesignIcon name="tune" /><h2>Filtros</h2></div>
            <div className="hr-filter-group">
              <label htmlFor="catalog-search" className="hr-filter-label">Buscar</label>
              <div className="hr-search"><DesignIcon name="search" /><input id="catalog-search" type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Nombre o descripción" /></div>
            </div>
            <fieldset className="hr-filter-group"><legend>Categorías</legend>
              <label className="hr-filter-option"><input type="radio" name="catalog-category" checked={!selectedCategory} onChange={() => changeCategory("")} /> Todas</label>
              {CATEGORIES.map((cat) => <label className="hr-filter-option" key={cat}><input type="radio" name="catalog-category" checked={selectedCategory === cat} onChange={() => changeCategory(cat)} /> <span>{cat}</span><small>{products.filter((p) => (p.category || "").toLowerCase() === cat.toLowerCase()).length}</small></label>)}
            </fieldset>
            <div className="hr-filter-group">
              <label htmlFor="catalog-price" className="hr-filter-label">Precio máximo</label>
              <div className="hr-price-range"><span>S/ 0</span><strong>S/ {activePrice.toLocaleString("es-PE")}</strong></div>
              <input id="catalog-price" aria-label="Precio máximo" type="range" min="0" max={maxPrice} step="50" value={activePrice} onChange={(e) => setPriceLimit(Number(e.target.value))} className="w-full" />
            </div>
            <fieldset className="hr-filter-group"><legend>Valoración</legend><label className="hr-filter-option"><input type="checkbox" checked={onlyTopRated} onChange={(e) => setOnlyTopRated(e.target.checked)} /><span className="text-amber-500">★</span> 4.5 o más</label></fieldset>
            <fieldset className="hr-filter-group"><legend>Disponibilidad</legend><label className="hr-filter-option"><input type="checkbox" checked={onlyInStock} onChange={(e) => setOnlyInStock(e.target.checked)} /> Solo con stock</label></fieldset>
            <button type="button" className="hr-secondary w-full" onClick={handleResetFilters}>Limpiar filtros</button>
          </aside>
          <section id="catalog-results" className="hr-results min-w-0" aria-label="Resultados de productos">
            <div className="hr-results-toolbar">
              <p aria-live="polite">{loading ? "Cargando productos..." : error ? "No se pudieron cargar los productos" : filteredProducts.length ? <>Mostrando <strong>{(currentPage-1)*PAGE_SIZE+1}–{Math.min(currentPage*PAGE_SIZE, filteredProducts.length)}</strong> de {filteredProducts.length} productos</> : "0 productos encontrados"}</p>
              <div className="hr-sort"><label htmlFor="catalog-sort">Ordenar por</label><select id="catalog-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)}><option value="name">Nombre (A–Z)</option><option value="rating-desc">Mejor valorados (★)</option><option value="reviews-desc">Más comentados</option><option value="price-asc">Precio: menor a mayor</option><option value="price-desc">Precio: mayor a menor</option></select></div>
            </div>
            {(searchQuery || selectedCategory || onlyTopRated || onlyInStock || activePrice < maxPrice) && <div className="hr-active-filters"><span>Filtros activos:</span>{searchQuery && <button onClick={() => setSearchQuery("")}>{searchQuery} ×</button>}{selectedCategory && <button onClick={() => changeCategory("")}>{selectedCategory} ×</button>}{onlyTopRated && <button onClick={() => setOnlyTopRated(false)}>4.5★ o más ×</button>}{onlyInStock && <button onClick={() => setOnlyInStock(false)}>Con stock ×</button>}{activePrice < maxPrice && <button onClick={() => setPriceLimit(null)}>Hasta S/ {activePrice} ×</button>}</div>}
            {loading ? <div className="hr-empty" role="status"><div className="hr-spinner" />Cargando productos...</div> : error ? <div className="hr-empty text-red-600" role="alert"><p>{error}</p><button className="hr-secondary" onClick={() => loadProducts()}>Reintentar</button></div> : !filteredProducts.length ? <div className="hr-empty"><DesignIcon name="search_off" className="text-4xl" /><h2>No se encontraron productos</h2><p>Prueba con otros filtros o términos de búsqueda.</p><button className="hr-secondary" onClick={handleResetFilters}>Limpiar filtros</button></div> : <>
              <div className="hr-product-grid hr-catalog-grid">{visibleProducts.map((p) => <ShopCard key={p.id} product={p} autoOpen={productIdParam !== null && Number(productIdParam) === p.id} onCloseModal={clearFocusedProduct} />)}</div>
              {pageCount > 1 && <nav className="hr-pagination" aria-label="Paginación de productos"><button disabled={currentPage === 1} onClick={() => goToPage(currentPage-1)} aria-label="Página anterior">‹</button>{pageNumbers.map((n,i) => <span className="flex items-center gap-1" key={n}>{i > 0 && n-pageNumbers[i-1] > 1 && <span className="px-1">…</span>}<button className={n === currentPage ? "is-current" : ""} aria-current={n === currentPage ? "page" : undefined} onClick={() => goToPage(n)}>{n}</button></span>)}<button disabled={currentPage === pageCount} onClick={() => goToPage(currentPage+1)} aria-label="Página siguiente">›</button></nav>}
            </>}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
