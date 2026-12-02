import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { getRole, getToken } from "../../utils/token";
import { API_BASE_URL } from "../../config/api";
import { getUserProfile } from "../../api/user";
import {
  getLocalStockDeltas,
  getProductRatingStats,
  getReviewsForProduct,
  submitProductReview,
  type ProductReview,
} from "../../api/realtimeSync";
import {
  IconCheck,
  IconLock,
  IconShoppingCart,
  IconStar,
  IconX,
} from "../ui/Icons";

export type Product = {
  id: number;
  name: string;
  price: number;
  description?: string;
  imageUrl?: string;
  stock?: number;
  category?: string;
};

interface ShopCardProps {
  product: Product;
  autoOpen?: boolean;
  onRatingLoaded?: (productId: number, averageRating: number, totalReviews: number) => void;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  product,
  autoOpen = false,
  onRatingLoaded,
}) => {
  const { addToCart, isOpen, toggleCart } = useCart();
  const isAdmin = getRole() === "ADMINISTRADOR";
  const isLoggedIn = Boolean(getToken());

  const [showDetails, setShowDetails] = useState<boolean>(autoOpen);
  const [imgError, setImgError] = useState<boolean>(false);
  const [localStock, setLocalStock] = useState<number | undefined>(() => {
    const deltas = getLocalStockDeltas();
    return deltas[product.id] !== undefined ? deltas[product.id] : product.stock;
  });

  const [ratingStats, setRatingStats] = useState(() =>
    getProductRatingStats(product.id, product.name),
  );
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    getReviewsForProduct(product.id, product.name),
  );
  const [reviewerName, setReviewerName] = useState<string>("Cliente Verificado");
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string>("");
  const [reviewSuccess, setReviewSuccess] = useState<string>("");

  useEffect(() => {
    if (autoOpen) {
      setShowDetails(true);
    }
  }, [autoOpen]);

  useEffect(() => {
    const deltas = getLocalStockDeltas();
    setLocalStock(deltas[product.id] !== undefined ? deltas[product.id] : product.stock);
  }, [product.id, product.stock]);

  useEffect(() => {
    const refreshStats = () => {
      const stats = getProductRatingStats(product.id, product.name);
      const list = getReviewsForProduct(product.id, product.name);
      const deltas = getLocalStockDeltas();
      setRatingStats(stats);
      setReviews(list);
      if (deltas[product.id] !== undefined) {
        setLocalStock(deltas[product.id]);
      }
      onRatingLoaded?.(product.id, stats.average, stats.count);
    };

    refreshStats();
    window.addEventListener("hurios-realtime-updated", refreshStats);
    return () => {
      window.removeEventListener("hurios-realtime-updated", refreshStats);
    };
  }, [product.id, product.name, onRatingLoaded]);

  useEffect(() => {
    if (showDetails && isLoggedIn) {
      getUserProfile()
        .then((profile) => {
          if (profile.fullName?.trim()) {
            setReviewerName(profile.fullName.trim());
          } else if (profile.email) {
            setReviewerName(profile.email.split("@")[0]);
          }
        })
        .catch(() => {
          // Mantener nombre predeterminado
        });
    }
  }, [showDetails, isLoggedIn]);

  const effectiveProduct: Product = {
    ...product,
    stock: localStock,
  };

  const imageUrl = product.imageUrl
    ? product.imageUrl.startsWith("http") ||
      product.imageUrl.startsWith("/assets") ||
      product.imageUrl.startsWith("blob:")
      ? product.imageUrl
      : `${API_BASE_URL}${product.imageUrl}`
    : "/assets/imgs/placeholder.svg";

  const handleOpenDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    setReviewError("");
    setReviewSuccess("");
    setRatingStats(getProductRatingStats(product.id, product.name));
    setReviews(getReviewsForProduct(product.id, product.name));
    setShowDetails(true);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (localStock !== undefined && localStock <= 0) return;
    addToCart(effectiveProduct);
    if (!isOpen) {
      toggleCart();
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) {
      setReviewError("Escribe un comentario breve sobre el producto");
      return;
    }

    setSubmittingReview(true);
    setReviewError("");
    setReviewSuccess("");

    try {
      await submitProductReview({
        productId: product.id,
        productName: product.name,
        userName: reviewerName,
        rating: newRating,
        comment: newComment.trim(),
        verifiedPurchase: true,
      });

      const stats = getProductRatingStats(product.id, product.name);
      setRatingStats(stats);
      setReviews(getReviewsForProduct(product.id, product.name));
      setNewComment("");
      setReviewSuccess("Valoración publicada en el catálogo");
      onRatingLoaded?.(product.id, stats.average, stats.count);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "No se pudo guardar la valoración",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const renderStars = (value: number, size = 14) => {
    const rounded = Math.round(value);
    return (
      <span
        className="inline-flex items-center gap-0.5"
        aria-label={`${value.toFixed(1)} de 5 estrellas`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <IconStar
            key={star}
            size={size}
            filled={star <= rounded}
            className={star <= rounded ? "text-[#D97706]" : "text-slate-300"}
          />
        ))}
      </span>
    );
  };

  const isOutOfStock = localStock !== undefined && localStock <= 0;
  const isLowStock = localStock !== undefined && localStock > 0 && localStock < 10;

  return (
    <>
      <article
        onClick={handleOpenDetails}
        className={`bg-white border rounded-xl p-4 flex flex-col cursor-pointer transition-colors duration-150 ${
          autoOpen
            ? "border-[#1E4068] ring-2 ring-[#1E4068]/20"
            : "border-slate-200/80 hover:border-slate-300"
        }`}
      >
        <div className="relative aspect-[4/3] w-full mb-3 overflow-hidden rounded-lg bg-[#F6F7F9] border border-slate-100">
          <img
            src={imgError ? "/assets/imgs/placeholder.svg" : imageUrl}
            alt={product.name}
            className="object-cover h-full w-full"
            onError={() => setImgError(true)}
            loading="lazy"
          />
          {product.category && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-white/95 border border-slate-200/80 text-[11px] font-medium text-slate-700">
              {product.category}
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold text-slate-900 line-clamp-2 min-h-[2.75rem]">
          {product.name}
        </h3>

        <div className="flex items-center gap-1.5 mt-1 mb-2">
          {renderStars(ratingStats.average, 13)}
          <span className="font-mono-num text-xs text-slate-500">
            {ratingStats.average.toFixed(1)} ({ratingStats.count})
          </span>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 flex-1 mb-3">
          {product.description || "Repuesto verificado en catálogo Hurios Rally"}
        </p>

        <div className="flex items-baseline justify-between gap-2 pt-3 border-t border-slate-100">
          <span className="font-mono-num text-lg font-semibold text-[#1E4068]">
            S/ {Number(product.price).toFixed(2)}
          </span>
          {localStock !== undefined && (
            <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-medium text-slate-700">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOutOfStock
                    ? "bg-[#DC2626]"
                    : isLowStock
                      ? "bg-[#B45309]"
                      : "bg-[#15803D]"
                }`}
              />
              {isOutOfStock ? "Agotado" : `Stock ${localStock} uds.`}
            </span>
          )}
        </div>

        <div
          className={`mt-3 grid gap-2 ${isAdmin ? "grid-cols-1" : "grid-cols-2"}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleOpenDetails}
            className="h-9 px-3 rounded-lg bg-[#EEF1F5] hover:bg-slate-200/80 text-slate-800 text-xs font-medium transition-colors duration-150 cursor-pointer"
          >
            Ver detalle
          </button>

          {!isAdmin && (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                isOutOfStock
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-[#1E4068] hover:bg-[#163152] text-white cursor-pointer active:scale-[0.98]"
              }`}
            >
              <IconShoppingCart size={14} />
              {isOutOfStock ? "Agotado" : "Agregar"}
            </button>
          )}
        </div>
      </article>

      {showDetails &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => setShowDetails(false)}
          >
            <div
              className="bg-white rounded-xl border border-slate-200 max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Encabezado modal */}
              <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs text-slate-500">
                      SKU #{product.id}
                    </span>
                    {product.category && (
                      <span className="px-2 py-0.5 rounded bg-[#EDF3FA] text-[#1E4068] text-xs font-medium">
                        {product.category}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 truncate mt-0.5">
                    {product.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-[#EEF1F5] text-slate-600 flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                  aria-label="Cerrar detalle"
                >
                  <IconX size={18} />
                </button>
              </div>

              <div className="p-6 space-y-8">
                {/* Ficha principal */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#F6F7F9] border border-slate-200/80">
                    <img
                      src={imgError ? "/assets/imgs/placeholder.svg" : imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={() => setImgError(true)}
                    />
                  </div>

                  <div className="md:col-span-7 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <span className="font-mono-num text-2xl font-semibold text-[#1E4068]">
                        S/ {Number(product.price).toFixed(2)}
                      </span>
                      {localStock !== undefined && (
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F6F7F9] border border-slate-200/80 font-mono-num text-xs font-medium text-slate-800">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isOutOfStock
                                ? "bg-[#DC2626]"
                                : isLowStock
                                  ? "bg-[#B45309]"
                                  : "bg-[#15803D]"
                            }`}
                          />
                          {isOutOfStock ? "Sin stock" : `Stock disponible: ${localStock} uds.`}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {renderStars(ratingStats.average, 15)}
                      <span className="font-mono-num text-xs text-slate-600">
                        {ratingStats.average.toFixed(1)} promedio · {ratingStats.count} valoraciones
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {product.description ||
                        "Repuesto disponible en almacén Hurios Rally Comas con garantía de compatibilidad y entrega directa."}
                    </p>

                    <div className="bg-[#F6F7F9] border border-slate-200/80 rounded-lg p-3.5 text-xs text-slate-600 space-y-1">
                      <div className="flex items-center gap-2 text-slate-800 font-medium">
                        <IconCheck size={14} className="text-[#15803D]" />
                        <span>Despacho en tienda Comas o envío coordinado</span>
                      </div>
                      <p>Incluye comprobante electrónico (Boleta o Factura SUNAT)</p>
                    </div>

                    {!isAdmin && (
                      <div className="pt-1 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            handleAddToCart(e);
                            setShowDetails(false);
                          }}
                          disabled={isOutOfStock}
                          className={`h-10 px-5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
                            isOutOfStock
                              ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                              : "bg-[#1E4068] hover:bg-[#163152] text-white cursor-pointer active:scale-[0.98]"
                          }`}
                        >
                          <IconShoppingCart size={16} />
                          {isOutOfStock ? "Producto agotado" : "Agregar al carrito"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sección de reseñas */}
                <div className="border-t border-slate-200 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-[#F6F7F9] border border-slate-200/80 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">
                      Escribir valoración
                    </h3>

                    {!isLoggedIn ? (
                      <div className="space-y-3 text-sm text-slate-600">
                        <div className="flex items-center gap-2 text-slate-700 font-medium">
                          <IconLock size={16} className="text-slate-500" />
                          <span>Inicia sesión para valorar este repuesto</span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Las opiniones verificadas ayudan a otros conductores a confirmar compatibilidad.
                        </p>
                        <Link
                          to="/login"
                          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium transition-colors duration-150"
                        >
                          Iniciar sesión
                        </Link>
                      </div>
                    ) : (
                      <form onSubmit={handleReviewSubmit} className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1.5">
                            Puntuación
                          </label>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setNewRating(star)}
                                className="p-1 rounded hover:bg-white cursor-pointer transition-colors duration-150"
                                aria-label={`${star} estrellas`}
                              >
                                <IconStar
                                  size={18}
                                  filled={star <= newRating}
                                  className={
                                    star <= newRating ? "text-[#D97706]" : "text-slate-300"
                                  }
                                />
                              </button>
                            ))}
                            <span className="ml-2 font-mono-num text-xs text-slate-600">
                              {newRating}/5
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1.5">
                            Comentario
                          </label>
                          <textarea
                            rows={3}
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Compatibilidad, acabado o tiempo de entrega"
                            className="w-full rounded-lg bg-white border border-slate-300 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1E4068] focus:ring-2 focus:ring-[#1E4068]/15"
                          />
                        </div>

                        {reviewError && (
                          <div className="text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-red-200 px-3 py-2 rounded-lg">
                            {reviewError}
                          </div>
                        )}
                        {reviewSuccess && (
                          <div className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-green-200 px-3 py-2 rounded-lg">
                            {reviewSuccess}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={submittingReview || !newComment.trim()}
                          className="w-full h-9 px-4 rounded-lg bg-[#1E4068] hover:bg-[#163152] text-white text-xs font-medium transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                        >
                          {submittingReview ? "Publicando..." : "Publicar valoración"}
                        </button>
                      </form>
                    )}
                  </div>

                  <div className="lg:col-span-7 flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Comentarios recientes ({reviews.length})
                      </h3>
                      <span className="font-mono-num text-xs font-medium text-[#1E4068] bg-[#EDF3FA] px-2.5 py-1 rounded">
                        Promedio {ratingStats.average.toFixed(1)} / 5.0
                      </span>
                    </div>

                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-white p-3.5 rounded-lg border border-slate-200/80"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-medium text-slate-900 truncate">
                                {rev.userName}
                              </span>
                              {rev.verifiedPurchase && (
                                <span className="text-[11px] font-medium bg-[#F0FDF4] text-[#15803D] border border-green-200 px-1.5 py-0.5 rounded shrink-0">
                                  Compra verificada
                                </span>
                              )}
                            </div>
                            <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                              {rev.createdAt === "Compra verificada"
                                ? "Verificada"
                                : new Date(rev.createdAt).toLocaleDateString("es-PE", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })}
                            </span>
                          </div>
                          <div className="mb-1.5">{renderStars(rev.rating, 12)}</div>
                          <p className="text-sm text-slate-600">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default ShopCard;
