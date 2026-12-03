import { Navigate, useParams } from "react-router-dom";
import Products from "./Products";

const CATEGORIES: { [key: string]: string } = {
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

export function Category() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const categoryName = categoryId ? CATEGORIES[categoryId] : undefined;
  if (!categoryName) return <Navigate to="/products" replace />;
  return <Products key={categoryId} categoryName={categoryName} />;
}
