import React from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "../ui/BrandLogo";

const Footer: React.FC = () => {
  return (
    <footer className="relative bg-[#050a11] text-[#d5dfeb] mt-auto border-t border-white/[0.12] overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-[2fr_1fr_1.4fr] gap-8 relative z-10">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <BrandLogo />
          </div>
          <div className="w-20 h-0.5 bg-[#0a7cff]" />
          <p className="text-xs text-[#a9b8ca] leading-relaxed max-w-xs">
            Repuestos y accesorios originales para Bajaj Torito, TVS King y
            motocicletas lineales en Lima Norte.
          </p>
          <p className="font-mono-num text-xs text-[#7d8da1]">RUC 20492248933</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#5fb0ff] mb-3">Enlaces</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link
                to="/"
                className="text-[#a9b8ca] hover:text-white transition-colors duration-150"
              >
                Inicio
              </Link>
            </li>
            <li>
              <Link
                to="/products"
                className="text-[#a9b8ca] hover:text-white transition-colors duration-150"
              >
                Productos
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className="text-[#a9b8ca] hover:text-white transition-colors duration-150"
              >
                Nosotros
              </Link>
            </li>
            <li>
              <Link
                to="/cart"
                className="text-[#a9b8ca] hover:text-white transition-colors duration-150"
              >
                Carrito de compras
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#5fb0ff] mb-3">Contacto</h3>
          <p className="text-xs text-[#a9b8ca]">
            Av. 22 de Agosto 1012, Comas, Lima
          </p>
          <p className="font-mono-num text-xs text-[#d5dfeb]">
            WhatsApp: +51 937 395 986
          </p>
          <p className="text-xs text-[#a9b8ca]">
            Correo: contacto@huriosrally.com
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-[#7d8da1] relative z-10">
        © {new Date().getFullYear()} Hurios Rally E.I.R.L. Todos los derechos
        reservados.
      </div>

      {/* Detalle geométrico discreto en esquina inferior derecha */}
      <div
        className="pointer-events-none absolute bottom-0 right-0 w-44 h-20 text-[#0057d9] opacity-35 checkers-pattern"
        style={{
          WebkitMaskImage:
            "linear-gradient(135deg, transparent 25%, black 100%)",
          maskImage: "linear-gradient(135deg, transparent 25%, black 100%)",
        }}
        aria-hidden="true"
      />
    </footer>
  );
};

export default Footer;
