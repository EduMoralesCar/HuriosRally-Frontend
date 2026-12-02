import React from "react";
import { Link } from "react-router-dom";

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#3B5180] text-white mt-auto border-t border-[#223150]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/imgs/logo.webp"
              alt="Hurios Rally"
              className="h-10 w-auto rounded bg-white/95 p-0.5"
            />
            <span className="text-base font-semibold tracking-tight text-white">
              Hurios Rally E.I.R.L.
            </span>
          </div>
          <p className="text-xs text-white/80 leading-relaxed max-w-xs">
            Repuestos y accesorios originales para Bajaj Torito, TVS King y motos
            lineales en Lima Norte.
          </p>
          <p className="font-mono-num text-xs text-white/75">RUC 20492248933</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Navegación</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/" className="text-white/80 hover:text-white hover:underline">
                Inicio
              </Link>
            </li>
            <li>
              <Link
                to="/products"
                className="text-white/80 hover:text-white hover:underline"
              >
                Catálogo de productos
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className="text-white/80 hover:text-white hover:underline"
              >
                Sobre nosotros
              </Link>
            </li>
            <li>
              <Link
                to="/cart"
                className="text-white/80 hover:text-white hover:underline"
              >
                Carrito de compras
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white mb-3">Contacto</h3>
          <p className="text-xs text-white/85">
            Av. 22 de Agosto 1012, Comas, Lima
          </p>
          <p className="font-mono-num text-xs text-white/85">
            WhatsApp: +51 937 395 986
          </p>
          <p className="text-xs text-white/85">
            Correo: contacto@huriosrally.com
          </p>
        </div>
      </div>

      <div className="border-t border-white/15 py-4 text-center text-xs text-white/75">
        © {new Date().getFullYear()} Hurios Rally E.I.R.L. Todos los derechos reservados.
      </div>
    </footer>
  );
};

export default Footer;
