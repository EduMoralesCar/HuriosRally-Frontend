import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import ProductCard from "../components/product/ProductCard";
import {
  addStockToProduct,
  createProduct,
  deleteProduct,
  searchProducts,
  syncProductsFromApi,
  updateProduct,
  uploadImage,
  type Product,
} from "../api/products";
import {
  getLocalStockDeltas,
  pushRealtimeNotification,
  recordStockOverride,
} from "../api/realtimeSync";
import { resolveProductImage } from "../utils/productImages";
import { getRole, getToken } from "../utils/token";
import {
  IconCheck,
  IconEdit,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconX,
} from "../components/ui/Icons";

const CATEGORIES = [
  "Motor",
  "Suspensión",
  "Frenos",
  "Eléctrico",
  "Accesorios",
  "Transmisión",
  "Carrocería",
  "Neumáticos",
  "Lubricantes",
  "Filtros",
];

export function Inventory() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"search" | "add">("search");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingApi, setSyncingApi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Stock modal
  const [showAddStockFor, setShowAddStockFor] = useState<number | null>(null);
  const [addQuantity, setAddQuantity] = useState("");
  const [stockLoading, setStockLoading] = useState(false);

  // Delete modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Edit modal
  const [showEditModal, setShowEditModal] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [editSelectedFile, setEditSelectedFile] = useState<File | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const editFileRef = useRef<HTMLInputElement | null>(null);

  // Nuevo producto
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newStock, setNewStock] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadProducts = async (searchQuery = "", silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const data = await searchProducts(searchQuery);
      const deltas = getLocalStockDeltas();
      setProducts(
        data.map((p) => ({
          ...p,
          stock: deltas[p.id] !== undefined ? deltas[p.id] : p.stock,
        })),
      );
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Error al cargar inventario",
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const queryRef = useRef(query);
  const isInitialSearchEffectRef = useRef(true);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  useEffect(() => {
    if (!getToken() || getRole() !== "ADMINISTRADOR") {
      navigate("/login");
      return;
    }
    void loadProducts("", false);
    const onRealtime = () => void loadProducts(queryRef.current, true);
    window.addEventListener("hurios-realtime-updated", onRealtime);
    return () => {
      window.removeEventListener("hurios-realtime-updated", onRealtime);
    };
  }, [navigate]);

  useEffect(() => {
    if (isInitialSearchEffectRef.current) {
      isInitialSearchEffectRef.current = false;
      return;
    }
    if (activeTab === "search") {
      const timer = setTimeout(() => {
        void loadProducts(query, true);
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [query, activeTab]);

  const confirmAddStock = async () => {
    if (showAddStockFor == null) return;
    const qty = parseInt(addQuantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setError("Ingresa una cantidad válida mayor a 0");
      return;
    }

    try {
      setStockLoading(true);
      setError(null);
      const prodTarget = products.find((p) => p.id === showAddStockFor);
      const result = await addStockToProduct(showAddStockFor, qty);
      recordStockOverride(showAddStockFor, result.newStock);

      setProducts((prev) =>
        prev.map((p) =>
          p.id === showAddStockFor ? { ...p, stock: result.newStock } : p,
        ),
      );

      if (prodTarget) {
        await pushRealtimeNotification({
          type: "STOCK_UPDATE",
          targetRole: "ALL",
          productId: prodTarget.id,
          titleAdmin: `Stock actualizado: ${prodTarget.name}`,
          messageAdmin: `Se agregaron ${qty} uds. Stock actual: ${result.newStock} uds.`,
          linkAdmin: "/inventario",
          titleClient: `Stock disponible: ${prodTarget.name}`,
          messageClient: `${prodTarget.name} cuenta con ${result.newStock} unidades listas para despacho.`,
          linkClient: `/products?productId=${prodTarget.id}`,
        });
      }

      setSuccessMessage(
        `Stock actualizado correctamente (${result.newStock} uds.)`,
      );
      setShowAddStockFor(null);
      setAddQuantity("");
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al agregar stock",
      );
    } finally {
      setStockLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(newPrice);
    const stockNum = parseInt(newStock || "0", 10);

    if (!newName.trim()) {
      setError("Ingresa el nombre del repuesto");
      return;
    }
    if (isNaN(priceNum) || priceNum < 0) {
      setError("Ingresa un precio válido");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let uploadedUrl: string | undefined;
      if (selectedFile) {
        const res = await uploadImage(selectedFile);
        uploadedUrl = res.imageUrl;
      }

      const productData = {
        name: newName.trim(),
        price: priceNum,
        description: newDesc.trim() || undefined,
        stock: isNaN(stockNum) ? 0 : stockNum,
        category: newCategory || undefined,
        imageUrl: uploadedUrl,
      };

      const created = await createProduct(productData);
      setProducts((prev) => [created, ...prev]);

      await pushRealtimeNotification({
        type: "PROMOTION",
        targetRole: "ALL",
        productId: created.id,
        titleAdmin: `Nuevo repuesto: ${created.name}`,
        messageAdmin: `Registrado a S/ ${Number(created.price).toFixed(2)} (${created.stock ?? 0} uds.).`,
        linkAdmin: "/inventario",
        titleClient: `Nuevo ingreso: ${created.name}`,
        messageClient: `Disponible ahora en catálogo a S/ ${Number(created.price).toFixed(2)}.`,
        linkClient: `/products?productId=${created.id}`,
      });

      setNewName("");
      setNewPrice("");
      setNewDesc("");
      setNewStock("");
      setNewCategory("");
      setPreview(null);
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setActiveTab("search");
      setSuccessMessage("Producto creado y publicado en el catálogo");
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al crear el producto",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSyncFromApi = async () => {
    try {
      setSyncingApi(true);
      setError(null);
      const result = await syncProductsFromApi();
      setSuccessMessage(
        `${result.message} (${result.nuevos_productos} nuevos productos)`,
      );
      await loadProducts(query);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al sincronizar con la API",
      );
    } finally {
      setSyncingApi(false);
    }
  };

  const openEditModal = (prod: Product) => {
    setShowEditModal(prod.id);
    setEditName(prod.name);
    setEditDesc(prod.description || "");
    setEditPrice(String(prod.price));
    setEditPreview(prod.imageUrl || null);
    setEditSelectedFile(null);
    setError(null);
  };

  const handleUpdateProduct = async () => {
    if (showEditModal == null) return;
    const priceNum = parseFloat(editPrice);
    if (!editName.trim() || isNaN(priceNum) || priceNum < 0) {
      setError("Verifica nombre y precio válidos");
      return;
    }

    try {
      setEditLoading(true);
      setError(null);

      let imageUrl: string | undefined;
      if (editSelectedFile) {
        const up = await uploadImage(editSelectedFile);
        imageUrl = up.imageUrl;
      }

      const updated = await updateProduct(showEditModal, {
        name: editName.trim(),
        description: editDesc.trim() || undefined,
        price: priceNum,
        ...(imageUrl ? { imageUrl } : {}),
      });

      setProducts((prev) =>
        prev.map((p) => (p.id === showEditModal ? updated : p)),
      );

      await pushRealtimeNotification({
        type: "PROMOTION",
        targetRole: "ALL",
        productId: updated.id,
        titleAdmin: `Producto actualizado: ${updated.name}`,
        messageAdmin: `Precio actualizado en catálogo: S/ ${Number(updated.price).toFixed(2)}.`,
        linkAdmin: "/inventario",
        titleClient: `Actualización en ${updated.name}`,
        messageClient: `Disponible ahora a S/ ${Number(updated.price).toFixed(2)}.`,
        linkClient: `/products?productId=${updated.id}`,
      });

      setShowEditModal(null);
      setSuccessMessage("Producto actualizado correctamente");
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al actualizar producto",
      );
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      setDeleteLoading(true);
      setError(null);
      const res = await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setShowDeleteConfirm(null);
      setSuccessMessage(res.message || "Producto eliminado");
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al eliminar producto",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <AdminLayout
      title="Inventario y stock"
      subtitle="Gestión de catálogo, reposición de unidades y actualización de precios"
      headerActions={
        <button
          type="button"
          onClick={handleSyncFromApi}
          disabled={syncingApi}
          className="btn-primary h-9 px-3.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <IconRefresh size={14} className={syncingApi ? "animate-spin" : ""} />
          <span>{syncingApi ? "Sincronizando..." : "Sincronizar catálogo"}</span>
        </button>
      }
    >
      {/* Pestañas superiores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-[#0e1621] border border-white/[0.08] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab("search")}
            className={`h-8 px-4 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
              activeTab === "search"
                ? "bg-[#0a7cff] text-white"
                : "text-[#a9b8ca] hover:text-[#f2f6fb]"
            }`}
          >
            <IconSearch size={14} />
            Búsqueda de artículos ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("add")}
            className={`h-8 px-4 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
              activeTab === "add"
                ? "bg-[#0a7cff] text-white"
                : "text-[#a9b8ca] hover:text-[#f2f6fb]"
            }`}
          >
            <IconPlus size={14} />
            Registrar repuesto
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="bg-[#0f241c] border border-[#4cc38a]/40 text-[#4cc38a] px-4 py-3 rounded-xl text-sm inline-flex items-center gap-2 w-full">
          <IconCheck size={16} />
          {successMessage}
        </div>
      )}

      {error && (
        <div className="bg-[#2a1215] border border-[#ef4444]/40 text-[#ff8a8a] px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {activeTab === "add" && (
        <form
          onSubmit={handleCreateProduct}
          className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-6 space-y-5"
        >
          <h2 className="text-base font-semibold text-[#f2f6fb]">
            Nuevo repuesto en catálogo
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Nombre del repuesto
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej. Kit pistón Torito RE"
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Precio (S/)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Stock inicial
              </label>
              <input
                type="number"
                min="0"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                placeholder="0"
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Categoría
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
              >
                <option value="">Seleccionar categoría</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Descripción técnica
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Compatibilidad, cilindrada y fabricante"
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                Imagen del repuesto
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    setPreview(URL.createObjectURL(file));
                  }
                }}
                className="text-xs text-[#a9b8ca] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#2a384a] file:bg-[#0a121d] file:text-xs file:font-medium file:text-[#d5dfeb] hover:file:border-[#0a7cff]"
              />
              {preview && (
                <img
                  src={preview}
                  alt="Vista previa"
                  className="mt-3 h-24 rounded-lg bg-[#0a121d] border border-[#2a384a] p-1 object-contain"
                />
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary h-10 px-5 text-xs disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Guardando..." : "Guardar producto"}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("search")}
              className="btn-outline-dark h-10 px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {activeTab === "search" && (
        <div className="space-y-5">
          <div className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-3.5 flex items-center gap-3">
            <IconSearch size={16} className="text-[#7d8da1] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar repuesto por nombre o descripción"
              className="flex-1 bg-transparent text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-xs text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>

          {loading ? (
            <div className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-8 text-sm text-[#7d8da1]">
              Cargando inventario...
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#0e1621] border border-white/[0.08] rounded-xl p-10 text-center text-sm text-[#a9b8ca]">
              No se encontraron productos para esta búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p) => (
                <div key={p.id} className="flex flex-col gap-2">
                  <ProductCard
                    product={{
                      id: p.id,
                      name: p.name,
                      description: p.description,
                      price: p.price,
                      imageUrl: p.imageUrl,
                      stock: p.stock,
                      category: p.category,
                    }}
                  />
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddStockFor(p.id);
                        setAddQuantity("");
                        setError(null);
                      }}
                      className="btn-primary col-span-2 h-9 text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <IconPlus size={14} />
                      Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="h-9 rounded-lg bg-[#0e1621] border border-[#2a384a] hover:border-[#0a7cff] text-[#d5dfeb] hover:text-[#f2f6fb] flex items-center justify-center cursor-pointer"
                      title="Editar producto"
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(p.id)}
                      className="h-9 rounded-lg bg-[#2a1215] border border-[#ef4444]/35 hover:bg-[#ef4444]/20 text-[#ff8a8a] flex items-center justify-center cursor-pointer"
                      title="Eliminar producto"
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Agregar Stock */}
      {showAddStockFor != null &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#f2f6fb]">
                  Agregar unidades al stock
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddStockFor(null)}
                  className="p-1 text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
                >
                  <IconX size={16} />
                </button>
              </div>
              <p className="text-xs text-[#a9b8ca]">
                Repuesto:{" "}
                <strong className="text-[#f2f6fb]">
                  {products.find((p) => p.id === showAddStockFor)?.name}
                </strong>
              </p>
              <input
                type="number"
                min="1"
                value={addQuantity}
                onChange={(e) => setAddQuantity(e.target.value.replace(/\D/g, ""))}
                placeholder="Cantidad a ingresar"
                disabled={stockLoading}
                className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStockFor(null)}
                  className="btn-outline-dark h-9 px-4 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={stockLoading || !addQuantity}
                  onClick={confirmAddStock}
                  className="btn-primary h-9 px-4 text-xs disabled:opacity-50 cursor-pointer"
                >
                  {stockLoading ? "Guardando..." : "Confirmar"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Modal Editar */}
      {showEditModal != null &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#f2f6fb]">
                  Editar repuesto
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditModal(null)}
                  className="p-1 text-[#a9b8ca] hover:text-[#f2f6fb] cursor-pointer"
                >
                  <IconX size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={editLoading}
                    className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#d5dfeb] mb-1">
                    Precio (S/)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    disabled={editLoading}
                    className="w-full h-10 bg-[#0a121d] border border-[#2a384a] rounded-lg px-3 font-mono-num text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#d5dfeb] mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  disabled={editLoading}
                  className="w-full bg-[#0a121d] border border-[#2a384a] rounded-lg p-3 text-sm text-[#f2f6fb] outline-none focus:border-[#0a7cff]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#d5dfeb] mb-1">
                  Actualizar imagen (opcional)
                </label>
                <input
                  ref={editFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setEditSelectedFile(file);
                      setEditPreview(URL.createObjectURL(file));
                    }
                  }}
                  className="text-xs text-[#a9b8ca] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#2a384a] file:bg-[#0a121d] file:text-xs file:font-medium file:text-[#d5dfeb] hover:file:border-[#0a7cff]"
                />
                {(editPreview || showEditModal != null) && (
                  <img
                    src={
                      editSelectedFile && editPreview
                        ? editPreview
                        : resolveProductImage(
                            products.find((p) => p.id === showEditModal) || {
                              imageUrl: editPreview || undefined,
                            },
                          )
                    }
                    alt="Vista previa"
                    className="mt-2 h-24 rounded-lg bg-[#0a121d] border border-[#2a384a] p-1 object-contain"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(null)}
                  className="btn-outline-dark h-9 px-4 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={editLoading}
                  onClick={handleUpdateProduct}
                  className="btn-primary h-9 px-4 text-xs disabled:opacity-50 cursor-pointer"
                >
                  {editLoading ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Modal Eliminar */}
      {showDeleteConfirm != null &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#0e1621] border border-[#2a384a] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-semibold text-[#ff8a8a]">
                Eliminar repuesto
              </h3>
              <p className="text-sm text-[#a9b8ca]">
                ¿Confirmas eliminar{" "}
                <strong className="text-[#f2f6fb]">
                  {products.find((p) => p.id === showDeleteConfirm)?.name}
                </strong>
                ? Esta acción no se puede revertir.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(null)}
                  className="btn-outline-dark h-9 px-4 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleteLoading}
                  onClick={() => void handleDeleteProduct(showDeleteConfirm)}
                  className="h-9 px-4 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  {deleteLoading ? "Eliminando..." : "Eliminar"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </AdminLayout>
  );
}

export default Inventory;
