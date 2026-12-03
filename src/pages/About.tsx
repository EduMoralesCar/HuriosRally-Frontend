import DesignIcon from "../components/ui/DesignIcon";
import Footer from "../components/layout/Footer";
import Navbar from "../components/layout/Navbar";
import { Link } from "react-router-dom";

const commitments = [
  { icon: "verified_user", title: "Calidad garantizada", text: "Todos nuestros productos pasan rigurosos controles de calidad." },
  { icon: "local_shipping", title: "Entrega rápida", text: "Envíos rápidos y seguros a todo el país." },
  { icon: "support_agent", title: "Soporte técnico", text: "Asesoría especializada antes y después de la compra." },
];

export function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="hr-ui hr-about flex-grow">
        <header className="hr-page-banner hr-about-banner">
          <div className="hr-container">
            <span className="hr-accent" aria-hidden="true" />
            <h1>Sobre <span>Nosotros</span></h1>
            <p>Conoce más sobre Hurios Rally, tu tienda de confianza para repuestos y accesorios de motocicletas.</p>
          </div>
        </header>
        <div className="hr-container hr-about-body">
          <img src="/assets/imgs/banner3.jpg" alt="Interior de la tienda Hurios Rally" className="hr-about-photo" />
          <section className="hr-about-intro">
            <img src="/assets/imgs/logo.webp" alt="Hurios Rally" />
            <div><h2>Especialistas en <span>repuestos y accesorios para motos</span></h2><p>En Hurios Rally nos especializamos en ofrecer repuestos y accesorios de alta calidad para motocicletas de todas las marcas. Con años de experiencia en el sector, nos hemos consolidado como la tienda de confianza para motociclistas que buscan calidad y garantía.</p><p>Nuestro compromiso es brindar productos originales y de primera calidad, acompañados de un servicio al cliente excepcional que garantiza la satisfacción de nuestros usuarios.</p></div>
          </section>
          <section className="hr-about-feature">
            <img src="/assets/imgs/banner1.jpg" alt="Repuestos y neumáticos en la tienda" loading="lazy" />
            <div><span className="hr-about-icon"><DesignIcon name="track_changes" /></span><h2>Nuestra Misión</h2><p>Proveer a los motociclistas repuestos y accesorios de la más alta calidad, garantizando seguridad, rendimiento y durabilidad en cada uno de nuestros productos.</p><p>Nos enfocamos en mantener un inventario completo de las mejores marcas del mercado, asegurando que nuestros clientes encuentren exactamente lo que necesitan para mantener sus motocicletas en óptimas condiciones.</p></div>
          </section>
          <section className="hr-about-feature hr-about-feature-alt">
            <img src="/assets/imgs/ventas_imagen.webp" alt="Atención a clientes de Hurios Rally" loading="lazy" />
            <div><span className="hr-about-icon"><DesignIcon name="workspace_premium" /></span><h2>Nuestra Experiencia</h2><p>Con más de una década en el mercado de repuestos para motocicletas, hemos construido una sólida reputación basada en la confianza, calidad y servicio excepcional.</p><p>Nuestro equipo de expertos conoce a fondo cada producto que ofrecemos, lo que nos permite brindar asesoría especializada y garantizar que cada cliente obtenga el repuesto correcto para su motocicleta.</p></div>
          </section>
          <section className="hr-about-commitments"><span className="hr-accent mx-auto" aria-hidden="true" /><h2>Nuestro Compromiso</h2><div className="hr-commitment-grid">{commitments.map(({icon,title,text}) => <article key={title}><span className="hr-about-icon"><DesignIcon name={icon} /></span><h3>{title}</h3><p>{text}</p></article>)}</div><Link to="/products" className="hr-primary">Explorar productos <span aria-hidden="true">→</span></Link></section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
