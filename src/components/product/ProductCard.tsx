import React from "react";
import { API_BASE_URL } from "../../config/api";

type Product = {
  id: number;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  stock?: number;
};

type ProductCardProps = {
  product: Product;
};

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [imgError, setImgError] = React.useState(false);

  const imageUrl = product.imageUrl
    ? product.imageUrl.startsWith("http") ||
      product.imageUrl.startsWith("/assets") ||
      product.imageUrl.startsWith("blob:")
      ? product.imageUrl
      : `${API_BASE_URL}${product.imageUrl}`
    : "/assets/imgs/placeholder.svg";

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col">
      <div className="aspect-[4/3] w-full mb-3 overflow-hidden rounded-lg bg-[#F3F9FF] border border-slate-100">
        <img
          src={imgError ? "/assets/imgs/placeholder.svg" : imageUrl}
          alt={product.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>

      <h3 className="text-base font-semibold text-[#0C1424] line-clamp-2">{product.name}</h3>
      {product.description && (
        <p className="text-sm text-slate-600 mt-1 line-clamp-2 flex-1">{product.description}</p>
      )}

      <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
        <span className="font-mono-num text-base font-semibold text-[#27557a]">
          S/ {Number(product.price).toFixed(2)}
        </span>
        {product.stock !== undefined && (
          <span
            className={`font-mono-num text-xs font-medium ${
              product.stock === 0
                ? "text-[#DC2626]"
                : product.stock < 10
                  ? "text-[#B45309]"
                  : "text-[#15803D]"
            }`}
          >
            {product.stock === 0 ? "Agotado" : `Stock ${product.stock} uds.`}
          </span>
        )}
      </div>
    </div>
  );
};

export default ProductCard;
