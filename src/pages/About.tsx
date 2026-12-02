import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import useReveal from "../hooks/useReveal";
import { IconClock, IconShield, IconTruck } from "../components/ui/Icons";

export function About() {
  useReveal();

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F9FF]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
          {/* Encabezado */}
          <section data-reveal className="max-w-3xl space-y-3">
            <span className="font-mono-num text-xs font-medium text-[#27557a]">
              Hurios Rally E.I.R.L. · RUC 20492248933
            </span>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0C1424]">
              Repuestos técnicos para mototaxis y motocicletas en Comas
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Abastecemos a conductores, propietarios de flotas y talleres mecánicos en Lima Norte
              con piezas originales y compatibles para Bajaj Torito, TVS King y modelos urbanos.
            </p>
          </section>

          {/* Fotografía principal + Ficha de operación */}
          <section data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-xl p-2">
              <img
                src="/assets/imgs/banner1.jpg"
                alt="Almacén de repuestos Hurios Rally en Comas"
                className="w-full h-64 sm:h-80 object-cover rounded-lg"
              />
            </div>

            <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-xl p-6 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#0C1424] mb-3">
                  Punto de atención directa
                </h2>
                <dl className="space-y-3 text-sm">
                  <div className="border-b border-slate-100 pb-2">
                    <dt className="text-xs text-slate-500">Dirección</dt>
                    <dd className="font-medium text-[#0C1424]">
                      Av. 22 de Agosto 1012, Comas, Lima
                    </dd>
                  </div>
                  <div className="border-b border-slate-100 pb-2">
                    <dt className="text-xs text-slate-500">WhatsApp técnico 24/7</dt>
                    <dd className="font-mono-num font-medium text-[#27557a]">
                      +51 937 395 986
                    </dd>
                  </div>
                  <div className="border-b border-slate-100 pb-2">
                    <dt className="text-xs text-slate-500">Horario en tienda</dt>
                    <dd className="font-mono-num font-medium text-[#0C1424]">
                      Lun - Sáb · 08:30 a 19:00
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Comprobantes electrónicos</dt>
                    <dd className="font-medium text-[#0C1424]">
                      Boleta y Factura SUNAT al instante
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* Misión */}
          <section data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-xl p-2">
              <img
                src="/assets/imgs/presentacion.webp"
                alt="Exhibición de piezas y repuestos Hurios Rally"
                className="w-full h-64 sm:h-72 object-cover rounded-lg"
              />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <span className="font-mono-num text-xs font-medium text-[#27557a]">
                Nuestra misión
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#0C1424]">
                Reducir tiempos de parada en ruta
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Cada día sin operar representa ingresos perdidos para el conductor de mototaxi.
                Por ello mantenemos inventario clasificado por sistema y año de fabricación,
                evitando devoluciones por incompatibilidad.
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Nuestra plataforma conecta el catálogo web con atención automatizada por WhatsApp
                fuera de horario para reservar piezas antes de llegar al taller.
              </p>
            </div>
          </section>

          {/* Experiencia */}
          <section data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 lg:order-2 bg-white border border-slate-200/80 rounded-xl p-2">
              <img
                src="/assets/imgs/ventas_imagen.webp"
                alt="Atención y despacho de repuestos en Hurios Rally"
                className="w-full h-64 sm:h-72 object-cover rounded-lg"
              />
            </div>
            <div className="lg:col-span-6 lg:order-1 space-y-4">
              <span className="font-mono-num text-xs font-medium text-[#27557a]">
                Trayectoria en el sector
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#0C1424]">
                Más de una década de experiencia mecánica
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Trabajamos con marcas líderes de pistones, kits de arrastre, zapatas de freno,
                carburadores, alternadores y lubricantes de alto kilometraje.
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Cada compra registra trazabilidad de stock en tiempo real y genera comprobante en
                formato PDF listo para descargar desde tu historial.
              </p>
            </div>
          </section>

          {/* Compromiso en 3 pilares */}
          <section data-reveal className="pb-4">
            <h2 className="text-xl font-semibold tracking-tight text-[#0C1424] mb-5">
              Nuestro compromiso de servicio
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EBF3FA] text-[#27557a] flex items-center justify-center">
                  <IconShield size={18} />
                </div>
                <h3 className="text-base font-semibold text-[#0C1424]">
                  Garantía de compatibilidad
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Piezas verificadas por modelo y cilindrada antes de despachar o entregar en tienda.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EBF3FA] text-[#27557a] flex items-center justify-center">
                  <IconClock size={18} />
                </div>
                <h3 className="text-base font-semibold text-[#0C1424]">
                  Cotización fuera de horario
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Consultas de stock y compatibilidad respondidas en segundos vía WhatsApp 24/7.
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EBF3FA] text-[#27557a] flex items-center justify-center">
                  <IconTruck size={18} />
                </div>
                <h3 className="text-base font-semibold text-[#0C1424]">
                  Entrega rápida en Lima Norte
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Despacho ágil en el día y recojo directo en Av. 22 de Agosto 1012, Comas.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default About;
