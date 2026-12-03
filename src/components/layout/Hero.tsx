import DesignIcon from "../ui/DesignIcon";
import { Link } from "react-router-dom";

export default function Hero() {
  return (
    <section className="hr-hero">
      <div className="hr-hero-image" aria-hidden="true" />
      <div className="hr-container hr-hero-content">
        <span className="hr-accent" aria-hidden="true" />
        <h1>HURIOS <span>RALLY</span></h1>
        <p>Repuestos y accesorios para tu motocicleta,<br className="hidden sm:block" /> con calidad y garantía.</p>
        <div className="flex flex-wrap gap-3 mt-5">
          <Link to="/products" className="hr-primary"><DesignIcon name="shopping_cart" /> Ver productos</Link>
          <a href="#categorias" className="hr-secondary">Explorar categorías</a>
        </div>
      </div>
    </section>
  );
}
