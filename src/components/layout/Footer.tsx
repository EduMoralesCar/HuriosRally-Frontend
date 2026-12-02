import React from "react";
import { Link } from "react-router-dom";

const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200/80 text-slate-600 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <img src="/assets/imgs/logo.webp" alt="Hurios Rally" className="h-8 w-auto" />
            <span className="text-base font-semibold text-slate-900">
              Hurios Rally E.I.R.L.
            </span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
            Repuestos y accesorios para mototaxis Bajaj Torito, TVS King y motocicletas lineales en Lima Norte.
          </p>
          <p className="font-mono-num text-xs text-slate-500 mt-3">
            RUC 20492248933 · Av. 22 de Agosto 1012, Comas
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Catálogo</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="text-slate-600 hover:text-slate-900 transition-colors duration-150">
                Inicio
              </Link>
            </li>
            <li>
              <Link to="/products" className="text-slate-600 hover:text-slate-900 transition-colors duration-150">
                Todos los repuestos
              </Link>
            </li>
            <li>
              <Link to="/about" className="text-slate-600 hover:text-slate-900 transition-colors duration-150">
                Sobre nosotros
              </Link>
            </li>
            <li>
              <Link to="/login" className="text-slate-600 hover:text-slate-900 transition-colors duration-150">
                Acceder a mi cuenta
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Atención</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="font-mono-num">
              WhatsApp:{" "}
              <a
                href="https://wa.me/51937395986"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1E4068] hover:underline"
              >
                +51 937 395 986
              </a>
            </li>
            <li>Tienda física: Lun a Sáb 08:00 - 18:00</li>
            <li>Asistente automatizado: 24 horas</li>
            <li>Correo: contacto@hurios.com</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-[#F6F7F9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} Hurios Rally E.I.R.L. Todos los derechos reservados
          </span>
          <span className="font-mono-num">Comas, Lima · Perú</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
