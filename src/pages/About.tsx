import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import useReveal from "../hooks/useReveal";
import { IconClock, IconShield, IconTarget, IconTruck } from "../components/ui/Icons";

export function About() {
  useReveal();

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
          {/* Hero Sobre Nosotros */}
          <section data-reveal className="text-center space-y-4">
            <p className="section-heading-bars font-display italic font-bold uppercase text-xs tracking-[0.4em] text-[#5fb0ff]">
              Sobre nosotros
            </p>
            <h1 className="font-display italic font-black uppercase text-4xl sm:text-5xl text-[#f2f6fb] leading-tight">
              Conoce a <span className="text-[#0a7cff]">Hurios Rally</span>
            </h1>

            <div className="max-w-4xl mx-auto rounded-2xl p-0.5 bg-gradient-to-br from-[#0a7cff]/70 via-[#0057d9]/40 to-[#0a7cff]/70">
              <div className="rounded-[0.9rem] overflow-hidden bg-[#0a121d]">
                <img
                  src="/assets/imgs/banner1.jpg"
                  alt="Almacén de repuestos Hurios Rally en Comas"
                  className="w-full h-60 sm:h-80 object-cover"
                />
              </div>
            </div>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#a9b8ca] leading-relaxed pt-2">
              En <span className="text-[#5fb0ff] font-medium">Hurios Rally E.I.R.L.</span>{" "}
              abastecemos a motociclistas, propietarios de mototaxis y talleres en Comas, Lima Norte,
              con repuestos originales y alternativos verificados por sistema y cilindrada.
            </p>
            <div className="w-28 h-0.5 mx-auto bg-gradient-to-r from-transparent via-[#0a7cff] to-transparent" />
          </section>

          {/* Tarjeta 1: Nuestra Misión */}
          <section
            data-reveal
            className="border border-[#0057d9]/80 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0b2a5b] via-[#07172f] to-[#040d1c] grid grid-cols-1 md:grid-cols-[1.1fr_1.3fr] items-stretch"
          >
            <div className="h-60 md:h-auto overflow-hidden md:story-clip-left">
              <img
                src="/assets/imgs/presentacion.webp"
                alt="Exhibición de repuestos en Hurios Rally"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-center space-y-3">
              <div className="inline-flex items-center gap-2.5 text-[#5fb0ff]">
                <IconTarget size={20} />
                <h2 className="text-xl font-bold text-[#f2f6fb]">Nuestra Misión</h2>
              </div>
              <p className="text-sm sm:text-base text-[#d5dfeb] leading-relaxed">
                Proveer a los motociclistas y conductores de vehículos menores repuestos y accesorios
                de la más alta calidad, garantizando seguridad, rendimiento y durabilidad en cada uno
                de nuestros productos.
              </p>
            </div>
          </section>

          {/* Tarjeta 2: Nuestra Experiencia */}
          <section
            data-reveal
            className="border border-[#0057d9]/80 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0b2a5b] via-[#07172f] to-[#040d1c] grid grid-cols-1 md:grid-cols-[1.3fr_1.1fr] items-stretch"
          >
            <div className="p-6 sm:p-8 flex flex-col justify-center space-y-3 order-2 md:order-1">
              <div className="inline-flex items-center gap-2.5 text-[#5fb0ff]">
                <IconShield size={20} />
                <h2 className="text-xl font-bold text-[#f2f6fb]">
                  Nuestra Experiencia
                </h2>
              </div>
              <p className="text-sm sm:text-base text-[#d5dfeb] leading-relaxed">
                Con más de una década en el mercado de repuestos en Lima Norte, mantenemos una sólida
                reputación basada en compatibilidad técnica, calidad de inventario y despacho directo.
              </p>
              <p className="text-sm text-[#a9b8ca] leading-relaxed">
                Nuestro equipo atiende de forma presencial en Av. 22 de Agosto 1012, Comas, y
                brinda respuesta automatizada 24/7 por WhatsApp para cotizaciones y seguimiento de
                pedidos.
              </p>
            </div>

            <div className="h-60 md:h-auto overflow-hidden order-1 md:order-2 md:story-clip-right">
              <img
                src="/assets/imgs/ventas_imagen.webp"
                alt="Atención y despacho en Hurios Rally Comas"
                className="w-full h-full object-cover"
              />
            </div>
          </section>

          {/* Nuestro Compromiso en 3 columnas */}
          <section data-reveal className="space-y-6 pb-4">
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#0a7cff]/60" />
              <h2 className="text-lg sm:text-xl font-semibold text-[#f2f6fb]">
                Nuestro Compromiso
              </h2>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#0a7cff]/60" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="border border-[#12498f] border-b-2 border-b-[#0a7cff] rounded-2xl bg-gradient-to-b from-[#071a35] to-[#040d1c] p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#0a7cff]/15 border border-[#0a7cff]/40 text-[#5fb0ff] flex items-center justify-center mx-auto">
                  <IconShield size={20} />
                </div>
                <h3 className="text-base font-semibold text-[#f2f6fb]">
                  Garantía de compatibilidad
                </h3>
                <p className="text-sm text-[#a9b8ca] leading-relaxed">
                  Piezas verificadas para Bajaj Torito, TVS King y motos lineales antes de cada
                  entrega en tienda o envío.
                </p>
              </div>

              <div className="border border-[#12498f] border-b-2 border-b-[#0a7cff] rounded-2xl bg-gradient-to-b from-[#071a35] to-[#040d1c] p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#0a7cff]/15 border border-[#0a7cff]/40 text-[#5fb0ff] flex items-center justify-center mx-auto">
                  <IconClock size={20} />
                </div>
                <h3 className="text-base font-semibold text-[#f2f6fb]">
                  Atención fuera de horario
                </h3>
                <p className="text-sm text-[#a9b8ca] leading-relaxed">
                  Consultas de disponibilidad y precios vía WhatsApp (+51 937 395 986) conectadas a
                  nuestro stock en vivo.
                </p>
              </div>

              <div className="border border-[#12498f] border-b-2 border-b-[#0a7cff] rounded-2xl bg-gradient-to-b from-[#071a35] to-[#040d1c] p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#0a7cff]/15 border border-[#0a7cff]/40 text-[#5fb0ff] flex items-center justify-center mx-auto">
                  <IconTruck size={20} />
                </div>
                <h3 className="text-base font-semibold text-[#f2f6fb]">
                  Entrega y comprobantes SUNAT
                </h3>
                <p className="text-sm text-[#a9b8ca] leading-relaxed">
                  Recojo en Comas (Lun–Sáb 08:30 a 19:00) o envío a domicilio con Boleta y Factura
                  PDF descargable.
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
