import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { getToken, isAdminSession } from "../../utils/token";
import { resolveProductImage } from "../../utils/productImages";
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
  onRatingLoaded?: (
    productId: number,
    averageRating: number,
    totalReviews: number,
  ) => void;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  product,
  autoOpen = false,
  onRatingLoaded,
}) => {
  const { addToCart, isOpen, toggleCart } = useCart();
  const isLoggedIn = Boolean(getToken());
  const isAdmin = isLoggedIn && isAdminSession();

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
        .catch(() => {});
    }
  }, [showDetails, isLoggedIn]);

  const effectiveProduct: Product = {
    ...product,
    stock: localStock,
  };

  const imageUrl = resolveProductImage(product);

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
            className={star <= rounded ? "text-[#eab308]" : "text-[#2a384a]"}
          />
        ))}
      </span>
    );
  };

  const isOutOfStock = localStock !== undefined && localStock <= 0;
  const isLowStock = localStock !== undefined && localStock > 0 && localStock <= 10;

  return (
    <>
      <article
        onClick={handleOpenDetails}
        className={`bg-gradient-to-b from-[#131e2c] to-[#0a111b] border rounded-xl p-2.5 flex flex-col cursor-pointer transition-[border-color,transform] duration-150 hover:-translate-y-0.5 ${
          autoOpen
            ? "border-[#0a7cff] ring-2 ring-[#0a7cff]/30"
            : "border-[#2a384a] hover:border-[#0a7cff]"
        }`}
      >
        <div className="relative aspect-[5/3] w-full mb-3 overflow-hidden rounded-lg bg-[#0c1420] border border-white/[0.06]">
          <img
            src={
              imgError ? "/assets/imgs/products/cilindro-piston.jpg" : imageUrl
            }
            alt={product.name}
            className="object-cover h-full w-full"
            onError={() => setImgError(true)}
            loading="lazy"
          />
          {product.category && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#060b12]/85 border border-white/10 text-[11px] font-medium text-[#d5dfeb]">
              {product.category}
            </span>
          )}
        </div>

        <div className="px-1.5 flex-1 flex flex-col">
          <h3 className="text-base font-semibold text-[#f2f6fb] line-clamp-2 min-h-[2.75rem]">
            {product.name}
          </h3>

          <div className="flex items-center gap-1.5 mt-1 mb-1.5">
            {renderStars(ratingStats.average, 13)}
            <span className="font-mono-num text-xs text-[#a9b8ca]">
              {ratingStats.average.toFixed(1)} ({ratingStats.count})
            </span>
          </div>

          <p className="text-xs text-[#a9b8ca] line-clamp-2 flex-1 mb-3">
            {product.description || "Repuesto verificado en catálogo Hurios Rally"}
          </p>

          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono-num text-xl font-bold text-[#f2f6fb]">
              S/ {Number(product.price).toFixed(2)}
            </span>
            {localStock !== undefined && (
              <span
                className={`font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  isOutOfStock
                    ? "bg-[#e5484d]/15 text-[#ff8a8a] border border-[#e5484d]/30"
                    : isLowStock
                      ? "bg-[#0057d9] text-white"
                      : "text-[#a9b8ca]"
                }`}
              >
                {isOutOfStock
                  ? "Agotado"
                  : isLowStock
                    ? `Quedan ${localStock}`
                    : `Stock ${localStock}`}
              </span>
            )}
          </div>

          <div
            className="space-y-2 pb-1"
            onClick={(e) => e.stopPropagation()}
          >
            {!isAdmin && (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`w-full h-9 px-3 text-xs inline-flex items-center justify-center gap-1.5 ${
                  isOutOfStock
                    ? "bg-[#131e2c] border border-[#2a384a] text-[#7d8da1] rounded-lg cursor-not-allowed"
                    : "btn-primary cursor-pointer"
                }`}
              >
                <IconShoppingCart size={14} />
                {isOutOfStock ? "Sin stock" : "Añadir al carrito"}
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenDetails}
              className="w-full h-9 px-3 btn-outline-dark text-xs font-medium cursor-pointer"
            >
              Ver detalles
            </button>
          </div>
        </div>
      </article>

      {showDetails &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => setShowDetails(false)}
          >
            <div
              className="bg-[#0e1621] text-[#f2f6fb] rounded-2xl border border-[#2a384a] max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Encabezado modal */}
              <div className="sticky top-0 z-10 bg-[#0e1621] border-b border-white/[0.08] px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs text-[#7d8da1]">
                      SKU #{product.id}
                    </span>
                    {product.category && (
                      <span className="px-2 py-0.5 rounded bg-[#0057d9]/25 border border-[#0a7cff]/40 text-[#5fb0ff] text-xs font-medium">
                        {product.category}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-[#f2f6fb] truncate mt-0.5">
                    {product.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="w-9 h-9 rounded-lg border border-[#2a384a] hover:bg-[#131e2c] text-[#a9b8ca] flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                  aria-label="Cerrar detalle"
                >
                  <IconX size={18} />
                </button>
              </div>

              <div className="p-6 space-y-8">
                {/* Ficha principal */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#0c1420] border border-[#2a384a]">
                    <img
                      src={
                        imgError
                          ? "/assets/imgs/products/cilindro-piston.jpg"
                          : imageUrl
                      }
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={() => setImgError(true)}
                    />
                  </div>

                  <div className="md:col-span-7 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <span className="font-mono-num text-2xl font-bold text-[#f2f6fb]">
                        S/ {Number(product.price).toFixed(2)}
                      </span>
                      {localStock !== undefined && (
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#131e2c] border border-[#2a384a] font-mono-num text-xs font-medium text-[#d5dfeb]">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isOutOfStock
                                ? "bg-[#e5484d]"
                                : isLowStock
                                  ? "bg-[#eab308]"
                                  : "bg-[#4cc38a]"
                            }`}
                          />
                          {isOutOfStock
                            ? "Sin stock"
                            : `Stock disponible: ${localStock} uds.`}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {renderStars(ratingStats.average, 15)}
                      <span className="font-mono-num text-xs text-[#a9b8ca]">
                        {ratingStats.average.toFixed(1)} promedio ·{" "}
                        {ratingStats.count} valoraciones
                      </span>
                    </div>

                    <p className="text-sm text-[#a9b8ca] leading-relaxed">
                      {product.description ||
                        "Repuesto disponible en almacén Hurios Rally Comas con garantía de compatibilidad y entrega directa."}
                    </p>

                    <div className="bg-[#0a121d] border border-[#2a384a] rounded-lg p-3.5 text-xs text-[#a9b8ca] space-y-1">
                      <div className="flex items-center gap-2 text-[#f2f6fb] font-medium">
                        <IconCheck size={14} className="text-[#4cc38a]" />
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
                          className={`h-10 px-5 text-sm inline-flex items-center gap-2 ${
                            isOutOfStock
                              ? "bg-[#131e2c] border border-[#2a384a] text-[#7d8da1] rounded-lg cursor-not-allowed"
                              : "btn-primary cursor-pointer"
                          }`}
                        >
                          <IconShoppingCart size={16} />
                          {isOutOfStock
                            ? "Producto agotado"
                            : "Añadir al carrito"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sección de reseñas */}
                <div className="border-t border-white/[0.08] pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-[#0a121d] border border-[#2a384a] rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-[#f2f6fb] mb-3">
                      Escribir valoración
                    </h3>

                    {!isLoggedIn ? (
                      <div className="space-y-3 text-sm text-[#a9b8ca]">
                        <div className="flex items-center gap-2 text-[#f2f6fb] font-medium">
                          <IconLock size={16} className="text-[#5fb0ff]" />
                          <span>Inicia sesión para valorar este repuesto</span>
                        </div>
                        <p className="text-xs text-[#7d8da1]">
                          Las opiniones verificadas ayudan a otros conductores a confirmar compatibilidad.
                        </p>
                        <Link
                          to="/login"
                          className="btn-primary inline-flex items-center justify-center h-9 px-4 text-xs"
                        >
                          Iniciar sesión
                        </Link>
                      </div>
                    ) : (
                      <form onSubmit={handleReviewSubmit} className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                            Puntuación
                          </label>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setNewRating(star)}
                                className="p-1 rounded hover:bg-[#131e2c] cursor-pointer transition-colors duration-150"
                                aria-label={`${star} estrellas`}
                              >
                                <IconStar
                                  size={18}
                                  filled={star <= newRating}
                                  className={
                                    star <= newRating
                                      ? "text-[#eab308]"
                                      : "text-[#2a384a]"
                                  }
                                />
                              </button>
                            ))}
                            <span className="ml-2 font-mono-num text-xs text-[#a9b8ca]">
                              {newRating}/5
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#d5dfeb] mb-1.5">
                            Comentario
                          </label>
                          <textarea
                            rows={3}
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Compatibilidad, acabado o tiempo de entrega"
                            className="w-full rounded-lg bg-[#0e1621] border border-[#2a384a] p-2.5 text-sm text-[#f2f6fb] placeholder:text-[#7d8da1] outline-none focus:border-[#0a7cff]"
                          />
                        </div>

                        {reviewError && (
                          <div className="text-xs font-medium text-[#ff8a8a] bg-[#e5484d]/15 border border-[#e5484d]/30 px-3 py-2 rounded-lg">
                            {reviewError}
                          </div>
                        )}
                        {reviewSuccess && (
                          <div className="text-xs font-medium text-[#4cc38a] bg-[#4cc38a]/15 border border-[#4cc38a]/30 px-3 py-2 rounded-lg">
                            {reviewSuccess}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={submittingReview || !newComment.trim()}
                          className="w-full h-9 px-4 btn-primary text-xs disabled:opacity-50 cursor-pointer"
                        >
                          {submittingReview
                            ? "Publicando..."
                            : "Publicar valoración"}
                        </button>
                      </form>
                    )}
                  </div>

                  <div className="lg:col-span-7 flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-[#f2f6fb]">
                        Comentarios recientes ({reviews.length})
                      </h3>
                      <span className="font-mono-num text-xs font-medium text-[#5fb0ff] bg-[#131e2c] border border-[#2a384a] px-2.5 py-1 rounded">
                        Promedio {ratingStats.average.toFixed(1)} / 5.0
                      </span>
                    </div>

                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-[#0a121d] p-3.5 rounded-lg border border-[#2a384a]"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-medium text-[#f2f6fb] truncate">
                                {rev.userName}
                              </span>
                              {rev.verifiedPurchase && (
                                <span className="text-[11px] font-medium bg-[#4cc38a]/15 text-[#4cc38a] border border-[#4cc38a]/30 px-1.5 py-0.5 rounded shrink-0">
                                  Compra verificada
                                </span>
                              )}
                            </div>
                            <span className="font-mono-num text-[11px] text-[#7d8da1] shrink-0">
                              {rev.createdAt === "Compra verificada"
                                ? "Verificada"
                                : new Date(rev.createdAt).toLocaleDateString(
                                    "es-PE",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    },
                                  )}
                            </span>
                          </div>
                          <div className="mb-1.5">{renderStars(rev.rating, 12)}</div>
                          <p className="text-sm text-[#a9b8ca]">{rev.comment}</p>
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
