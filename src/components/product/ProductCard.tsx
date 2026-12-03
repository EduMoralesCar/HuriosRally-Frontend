import React from "react";
import { resolveProductImage } from "../../utils/productImages";

type Product = {
  id: number;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  stock?: number;
  category?: string;
};

type ProductCardProps = {
  product: Product;
};

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [imgError, setImgError] = React.useState(false);

  const imageUrl = resolveProductImage(product);

  return (
    <div className="bg-gradient-to-b from-[#131e2c] to-[#0a111b] border border-[#2a384a] hover:border-[#0a7cff] rounded-xl p-3.5 flex flex-col transition-colors duration-150">
      <div className="aspect-[5/3] w-full mb-3 overflow-hidden rounded-lg bg-[#0c1420] border border-white/[0.06]">
        <img
          src={imgError ? "/assets/imgs/products/cilindro-piston.jpg" : imageUrl}
          alt={product.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>

      <h3 className="text-base font-semibold text-[#f2f6fb] line-clamp-2">
        {product.name}
      </h3>
      {product.description && (
        <p className="text-xs text-[#a9b8ca] mt-1 line-clamp-2 flex-1">
          {product.description}
        </p>
      )}

      <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/[0.08]">
        <span className="font-mono-num text-lg font-bold text-[#f2f6fb]">
          S/ {Number(product.price).toFixed(2)}
        </span>
        {product.stock !== undefined && (
          <span
            className={`font-mono-num text-xs font-medium ${
              product.stock === 0
                ? "text-[#e5484d]"
                : product.stock < 10
                  ? "text-[#eab308]"
                  : "text-[#4cc38a]"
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
