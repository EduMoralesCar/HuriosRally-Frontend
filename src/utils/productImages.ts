import { API_BASE_URL } from "../config/api";

export interface ProductImageCandidate {
  id?: number;
  name?: string;
  description?: string;
  category?: string;
  imageUrl?: string;
}

function normalizeText(value?: string): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isCustomUploadedImage(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();

  if (lower.startsWith("blob:") || lower.startsWith("data:")) return true;
  if (lower.includes("/uploads/") || lower.startsWith("uploads/")) return true;
  if (lower.includes("supabase.co/storage")) return true;

  if (lower.includes("commons.wikimedia.org")) return false;
  if (lower.startsWith("/assets/imgs/products/")) return true;
  if (lower.startsWith("/assets/imgs/")) return false;
  if (lower.includes("placeholder")) return false;

  return lower.startsWith("http://") || lower.startsWith("https://");
}

function formatCustomUrl(url: string): string {
  const trimmed = url.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/assets/")
  ) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

function pickFromPool(assets: string[], product: ProductImageCandidate): string {
  if (assets.length === 1) return assets[0];
  const key = `${product.id ?? 0}:${normalizeText(product.name)}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = (hash >>> 0) % assets.length;
  return assets[idx];
}

interface ImageRule {
  test: (text: string, cat: string, name: string) => boolean;
  assets: string[];
}

const P = "/assets/imgs/products";
const A = "/assets/imgs";

const IMAGE_RULES: ImageRule[] = [
  // Carrocería & chasis específicos con foto real de tienda o moto
  {
    test: (_t, _c, n) => /\b(chasis|parador lateral)\b/.test(n) && n.includes("bross"),
    assets: [`${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`],
  },
  {
    test: (_t, _c, n) =>
      n.includes("trapecio") || n.includes("basculante") || n.includes("brazo oscilante"),
    assets: [`${A}/trapecio_bross.webp`, `${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`],
  },
  {
    test: (_t, _c, n) => n.includes("tubo de escape") || n.includes("silenciador"),
    assets: [`${A}/tubo_de_escape.webp`, `${P}/motor-escape-real-1.jpg`, `${P}/motor-escape-real-2.jpg`],
  },
  {
    test: (_t, _c, n) => n.includes("corona con ruster"),
    assets: [`${A}/corona_con_ruster.webp`],
  },
  {
    test: (_t, _c, n) => n.includes("guardafango"),
    assets: [`${A}/guardafango_delantero.webp`],
  },
  {
    test: (_t, _c, n) => n.includes("mascara") || n.includes("carenado") || n.includes("cola trasera"),
    assets: [`${A}/mascara_invicta_moderna.webp`, `${A}/tapa_lateral_bera.webp`],
  },
  {
    test: (_t, _c, n) => n.includes("asiento") && !n.includes("funda"),
    assets: [`${A}/asiento_carguero.webp`, `${P}/carr-asiento-real-1.jpg`, `${P}/carr-asiento-real-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      (n.includes("tanque") || n.includes("tapa de tanque")) && !n.includes("colador"),
    assets: [`${A}/tanque_carguero.webp`, `${P}/carr-tanque-1.jpg`, `${P}/carr-tanque-2.jpg`],
  },
  {
    test: (_t, _c, n) => n.includes("plastiqueria") || n.includes("tapa lateral"),
    assets: [`${A}/platiqueria_para_moto.webp`, `${A}/tapa_lateral_bera.webp`],
  },
  {
    test: (_t, _c, n) => /\b(espejo|espejos)\b/.test(n),
    assets: [`${P}/carr-espejo-2.jpg`, `${P}/carr-espejo-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(parabrisas|capota|techo|puerta de lona|cortina|funda de asiento)\b/.test(n),
    assets: [`${P}/carr-mototaxi-1.jpg`, `${P}/carr-mototaxi-2.jpg`, `${P}/carr-mototaxi-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(baul|caja de carga|parrilla|defensa|protector de motor)\b/.test(n),
    assets: [`${P}/carr-defensa-1.jpg`, `${P}/carr-asiento-real-1.jpg`, `${P}/carr-asiento-real-2.jpg`],
  },

  // Accesorios específicos
  {
    test: (_t, _c, n) => /\b(casco)\b/.test(n),
    assets: [`${P}/acc-casco-1.jpg`, `${P}/acc-casco-2.jpg`, `${P}/acc-casco-4.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(guantes|chaleco|rodilleras|coderas|pantalon y casaca|impermeable)\b/.test(n),
    assets: [`${P}/acc-guantes-1.jpg`, `${P}/acc-chaleco-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(candado|alarma antirrobo)\b/.test(n),
    assets: [`${P}/acc-candado-3.jpg`, `${P}/acc-candado-real-2.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(manubrio|punos|estribos|pedalines|pisadera|caballete|parador|soporte de celular|cargador usb)\b/.test(n),
    assets: [
      `${P}/acc-manubrio-1.jpg`,
      `${P}/acc-manubrio-3.jpg`,
      `${P}/acc-manillar-real-1.jpg`,
      `${P}/acc-manillar-real-2.jpg`,
      `${P}/acc-manillar-real-3.jpg`,
    ],
  },
  {
    test: (_t, _c, n) =>
      /\b(botiquin|triangulo|extintor|linterna|parlante|cuerdas|red de carga|cubierta)\b/.test(n),
    assets: [`${P}/acc-emergencia-1.jpg`, `${P}/acc-emergencia-2.jpg`, `${P}/acc-carga-2.jpg`, `${P}/acc-chaleco-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(herramientas|bomba de aire|compresor)\b/.test(n),
    assets: [`${P}/acc-herramienta-1.jpg`, `${P}/acc-herramienta-2.jpg`, `${P}/acc-herramienta-3.jpg`],
  },

  // Frenos
  {
    test: (_t, _c, n) =>
      /\b(bomba de freno|bombin|cilindro maestro|kit de reparacion de bombin)\b/.test(n),
    assets: [`${P}/freno-bomba-1.jpg`, `${P}/freno-bomba-2.jpg`, `${P}/freno-bomba-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(manguera de freno|cable de freno)\b/.test(n),
    assets: [`${P}/freno-manguera-1.jpg`, `${P}/filtro-manguera-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(liquido de frenos|dot 3|dot 4|limpiador de frenos)\b/.test(n),
    assets: [`${P}/freno-liquido-real-2.jpg`, `${P}/lub-aceite-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(mordaza|caliper|pernos de mordaza)\b/.test(n),
    assets: [`${P}/freno-caliper-1.jpg`, `${P}/freno-caliper-2.jpg`, `${P}/freno-disco-real-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(pastillas de freno)\b/.test(n),
    assets: [`${P}/freno-pastillas-1.jpg`, `${P}/freno-pastillas-3.jpg`, `${P}/freno-caliper-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(disco de freno)\b/.test(n),
    assets: [
      `${P}/freno-disco-1.jpg`,
      `${P}/freno-disco-2.jpg`,
      `${P}/freno-disco-3.jpg`,
      `${P}/freno-disco-4.jpg`,
      `${P}/freno-disco-real-1.jpg`,
      `${P}/freno-disco-real-2.jpg`,
    ],
  },
  {
    test: (_t, _c, n) => /\b(palanca de freno|pedal de freno|interruptor de luz de freno)\b/.test(n),
    assets: [`${P}/freno-palanca-2.jpg`, `${P}/acc-manillar-real-3.jpg`, `${P}/acc-manubrio-1.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(zapata|zapatas|tambor de freno|campana de freno|kit de frenos|leva de freno|eje de leva|brazo regulador de freno|varilla de freno|tuerca mariposa|resortes de zapata)\b/.test(n),
    assets: [`${P}/freno-zapata-1.jpg`, `${P}/freno-tambor-2.jpg`, `${P}/freno-tambor-3.jpg`],
  },

  // Filtros
  {
    test: (_t, _c, n) =>
      /\b(filtro de gasolina|llave de combustible|malla colador|manguera de admision|manguera de gasolina|abrazaderas de manguera)\b/.test(n),
    assets: [
      `${P}/filtro-extra-1.jpg`,
      `${P}/filtro-extra-2.jpg`,
      `${P}/filtro-extra-3.jpg`,
      `${P}/filtro-extra-5.jpg`,
      `${P}/filtro-extra-6.jpg`,
      `${P}/filtro-manguera-1.jpg`,
    ],
  },
  {
    test: (_t, _c, n) =>
      /\b(filtro de aceite|filtro centrifugo|tapa de filtro centrifugo|malla coladera|tapon de drenaje|respiradero)\b/.test(n),
    assets: [
      `${P}/filtro-aceite-1.jpg`,
      `${P}/filtro-aceite-2.jpg`,
      `${P}/filtro-aceite-3.jpg`,
      `${P}/filtro-aceite-4.jpg`,
      `${P}/filtro-drenaje-1.jpg`,
    ],
  },
  {
    test: (_t, _c, n) =>
      /\b(filtro de aire|caja de filtro|espuma para filtro|limpiador de filtros|aceite para filtro de aire)\b/.test(n),
    assets: [
      `${A}/filtros_de_aire_universal.webp`,
      `${P}/filtro-extra-3.jpg`,
      `${P}/filtro-extra-1.jpg`,
    ],
  },

  // Lubricantes
  {
    test: (_t, _c, n) =>
      /\b(grasa|sellador|silicona|traba roscas)\b/.test(n),
    assets: [
      `${P}/lub-grasa-real-1.jpg`,
      `${P}/lub-grasa-real-2.jpg`,
      `${P}/lub-sellador-1.jpg`,
      `${P}/lub-sellador-2.jpg`,
    ],
  },
  {
    test: (_t, _c, n) =>
      /\b(spray|aerosol|aflojatodo|desengrasante|limpiador de cadenas|lubricante de cadena|limpia carburador|abrillantador)\b/.test(n),
    assets: [
      `${P}/trans-extra-6.jpg`,
      `${P}/lub-sellador-1.jpg`,
      `${P}/lub-aceite-real-4.jpg`,
      `${P}/lub-aceite-1.jpg`,
    ],
  },
  {
    test: (_t, c, n) =>
      c === "lubricantes" || /\b(aceite|valvulina|aditivo)\b/.test(n),
    assets: [
      `${P}/lub-aceite-1.jpg`,
      `${P}/lub-trans-3.jpg`,
      `${P}/lub-aceite-real-3.jpg`,
      `${P}/lub-aceite-real-4.jpg`,
      `${P}/freno-liquido-real-2.jpg`,
    ],
  },

  // Neumáticos y cámaras
  {
    test: (_t, _c, n) =>
      /\b(camara de aire|cinta protectora)\b/.test(n),
    assets: [`${P}/neum-camara-1.jpg`, `${P}/neum-camara-2.jpg`, `${P}/neum-camara-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(parches|vulcanizar|tubeless|palancas desmontadoras)\b/.test(n),
    assets: [`${P}/neum-parche-1.jpg`, `${P}/neum-parche-2.jpg`, `${P}/neum-parche-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(rin|aro)\b/.test(n),
    assets: [`${P}/neum-rin-real-1.jpg`, `${P}/neum-rin-real-2.jpg`, `${P}/neum-rin-real-3.jpg`, `${P}/neum-scooter-2.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(todo terreno|tacos|carga)\b/.test(n) && (n.includes("neumatico") || n.includes("llanta")),
    assets: [`${P}/neum-llanta-real-3.jpg`, `${P}/neum-calle-2.jpg`, `${P}/neum-llanta-real-4.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(scooter|4\.00-8|3\.50-10)\b/.test(n),
    assets: [`${P}/neum-scooter-2.jpg`, `${P}/neum-scooter-3.jpg`, `${A}/llanta.webp`],
  },
  {
    test: (_t, c, n) =>
      c === "neumaticos" || /\b(llanta|neumatico)\b/.test(n),
    assets: [
      `${A}/llanta.webp`,
      `${P}/neum-calle-2.jpg`,
      `${P}/neum-llanta-real-1.jpg`,
      `${P}/neum-llanta-real-2.jpg`,
      `${P}/neum-llanta-real-4.jpg`,
      `${P}/neum-llanta-real-5.jpg`,
    ],
  },

  // Motor
  {
    test: (_t, _c, n) =>
      /\b(carburador|aguja y flotador|multiple de admision|manguito de carburador)\b/.test(n),
    assets: [`${P}/motor-carburador-1.jpg`, `${P}/motor-carburador-2.jpg`, `${P}/motor-carburador-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(anillos de piston)\b/.test(n),
    assets: [`${P}/motor-anillos-1.jpg`, `${P}/motor-anillos-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(cilindro completo|bloque)\b/.test(n) && !n.includes("cilindro maestro"),
    assets: [`${P}/motor-cilindro-real-1.jpg`, `${P}/motor-cilindro-real-2.jpg`, `${P}/motor-cilindro-real-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(piston|bulon)\b/.test(n) && !n.includes("cilindro maestro"),
    assets: [`${P}/motor-piston-1.jpg`, `${P}/motor-piston-3.jpg`, `${P}/motor-piston-4.jpg`, `${P}/motor-anillos-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(arbol de levas|balancin|balancines)\b/.test(n),
    assets: [`${P}/motor-leva-real-1.jpg`, `${P}/motor-leva-real-2.jpg`, `${P}/motor-leva-real-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(valvulas|guias de valvula|resortes de valvula)\b/.test(n),
    assets: [`${P}/motor-valvulas-1.jpg`, `${P}/motor-culata-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(culata|tapa de culata)\b/.test(n),
    assets: [`${P}/motor-culata-1.jpg`, `${P}/motor-culata-2.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(ciguenal|biela)\b/.test(n) && !n.includes("reten de ciguenal"),
    assets: [`${P}/motor-ciguenal-real-1.jpg`, `${P}/motor-ciguenal-real-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(cadena de distribucion|tensor de cadena de distribucion)\b/.test(n),
    assets: [`${P}/motor-distribucion-1.jpg`, `${P}/motor-distribucion-2.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(empaquetadura|empaques|reten|retenes|arandelas)\b/.test(n) && !n.includes("horquilla"),
    assets: [`${P}/motor-empaque-1.jpg`, `${P}/motor-empaque-2.jpg`, `${P}/motor-empaque-3.jpg`, `${P}/filtro-drenaje-1.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(carter|bomba de aceite|pedal de arranque|volante magnetico|tacos de soporte)\b/.test(n),
    assets: [`${P}/motor-carter-1.jpg`, `${P}/motor-carter-2.jpg`, `${P}/motor-cilindro-real-3.jpg`],
  },

  // Eléctrico
  {
    test: (_t, _c, n) => /\b(bujia)\b/.test(n) && !n.includes("capuchon") && !n.includes("cable"),
    assets: [
      `${P}/elec-bujia-1.jpg`,
      `${P}/elec-bujia-real-1.jpg`,
      `${P}/elec-bujia-real-2.jpg`,
      `${P}/elec-bujia-real-3.jpg`,
      `${P}/elec-bujia-real-4.jpg`,
    ],
  },
  {
    test: (_t, _c, n) => /\b(bobina|cdi|regulador|estator|pickup|capuchon|cable de bujia)\b/.test(n),
    assets: [`${P}/elec-bobina-real-2.jpg`, `${P}/elec-bobina-real-3.jpg`, `${P}/elec-arrancador-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(cargador de bateria)\b/.test(n),
    assets: [`${P}/elec-cargador-1.jpg`, `${P}/elec-cargador-2.jpg`, `${P}/elec-arrancador-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(bateria)\b/.test(n),
    assets: [`${P}/elec-bateria-1.jpg`, `${P}/elec-bateria-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(arrancador|rele de arranque|solenoide)\b/.test(n),
    assets: [`${P}/elec-arrancador-2.jpg`, `${P}/elec-bobina-real-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(faro|foco|direccionales|luz de stop)\b/.test(n),
    assets: [
      `${P}/elec-faro-real-1.jpg`,
      `${P}/elec-faro-real-2.jpg`,
      `${P}/elec-faro-real-3.jpg`,
      `${P}/elec-faro-real-4.jpg`,
    ],
  },
  {
    test: (_t, _c, n) => /\b(claxon)\b/.test(n),
    assets: [`${P}/elec-claxon-real-1.jpg`, `${P}/elec-claxon-real-2.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(arnes|chapa de contacto|fusibles|interruptor|switch de luces)\b/.test(n),
    assets: [`${P}/elec-arnes-1.jpg`, `${P}/elec-arnes-2.jpg`, `${P}/acc-manillar-real-3.jpg`],
  },

  // Transmisión
  {
    test: (_t, _c, n) => /\b(embrague)\b/.test(n) && !n.includes("cable"),
    assets: [`${P}/trans-embrague-4.jpg`, `${P}/trans-embrague-real-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(cruceta|cardan|semieje|palier)\b/.test(n),
    assets: [`${P}/trans-cardan-real-1.jpg`, `${P}/trans-cardan-real-2.jpg`, `${P}/susp-eje-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(diferencial)\b/.test(n),
    assets: [`${P}/trans-diferencial-1.jpg`, `${P}/trans-diferencial-3.jpg`],
  },
  {
    test: (_t, _c, n) =>
      /\b(caja de cambios|eje primario|eje secundario|engranaje|horquilla de cambios)\b/.test(n),
    assets: [`${P}/trans-caja-real-1.jpg`, `${P}/trans-caja-real-2.jpg`, `${P}/trans-caja-real-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(cable de embrague|palanca de cambios)\b/.test(n),
    assets: [`${P}/freno-manguera-1.jpg`, `${P}/acc-manillar-real-3.jpg`, `${P}/acc-manubrio-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(catalina|pinon|corona)\b/.test(n),
    assets: [
      `${A}/corona_con_ruster.webp`,
      `${P}/trans-corona-real-3.jpg`,
      `${P}/trans-corona-real-4.jpg`,
      `${P}/trans-extra-1.jpg`,
      `${P}/trans-extra-3.jpg`,
    ],
  },
  {
    test: (_t, _c, n) =>
      /\b(kit de arrastre|cadena|eslabon|guardacadena|tensor de cadena)\b/.test(n),
    assets: [
      `${P}/trans-cadena-real-1.jpg`,
      `${P}/trans-extra-1.jpg`,
      `${P}/trans-extra-3.jpg`,
      `${P}/trans-extra-5.jpg`,
      `${P}/trans-extra-6.jpg`,
    ],
  },

  // Suspensión y rodamientos
  {
    test: (_t, _c, n) => /\b(rodamiento|rodamientos)\b/.test(n),
    assets: [`${P}/susp-rodamiento-1.jpg`, `${P}/susp-rodamiento-real-2.jpg`, `${P}/susp-rodamiento-real-3.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(horquilla|barras de horquilla|guardapolvos)\b/.test(n),
    assets: [`${P}/susp-horquilla-2.jpg`, `${P}/susp-horquilla-3.jpg`, `${P}/neum-rin-real-1.jpg`],
  },
  {
    test: (_t, _c, n) => /\b(amortiguador|amortiguadores|resortes de amortiguador|topes de suspension)\b/.test(n),
    assets: [
      `${P}/susp-amortiguador-real-1.jpg`,
      `${P}/susp-amortiguador-real-2.jpg`,
      `${P}/susp-amortiguador-real-3.jpg`,
      `${P}/susp-amortiguador-real-4.jpg`,
    ],
  },
  {
    test: (_t, c, n) =>
      c === "suspension" ||
      /\b(eje|bocinas|bujes|mesa de direccion|tijera|barra de direccion|barra estabilizadora|brazo de suspension|terminal de direccion)\b/.test(n),
    assets: [
      `${P}/susp-eje-1.jpg`,
      `${P}/susp-rodamiento-real-2.jpg`,
      `${P}/susp-rodamiento-real-3.jpg`,
      `${A}/trapecio_bross.webp`,
      `${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`,
    ],
  },
];

const CATEGORY_FALLBACKS: Record<string, string[]> = {
  motor: [`${P}/motor-piston-4.jpg`, `${P}/motor-culata-2.jpg`, `${P}/motor-cilindro-real-1.jpg`],
  frenos: [`${P}/freno-disco-1.jpg`, `${P}/freno-pastillas-1.jpg`, `${P}/freno-zapata-1.jpg`],
  transmision: [`${P}/trans-cadena-real-1.jpg`, `${P}/trans-extra-1.jpg`, `${A}/corona_con_ruster.webp`],
  neumaticos: [`${A}/llanta.webp`, `${P}/neum-calle-2.jpg`, `${P}/neum-llanta-real-4.jpg`],
  lubricantes: [`${P}/lub-aceite-1.jpg`, `${P}/lub-trans-3.jpg`, `${P}/lub-aceite-real-4.jpg`],
  filtros: [`${A}/filtros_de_aire_universal.webp`, `${P}/filtro-aceite-1.jpg`, `${P}/filtro-extra-5.jpg`],
  suspension: [`${P}/susp-amortiguador-real-4.jpg`, `${P}/susp-horquilla-3.jpg`, `${P}/susp-eje-1.jpg`],
  chasis: [`${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`, `${A}/trapecio_bross.webp`],
  electrico: [`${P}/elec-bujia-real-2.jpg`, `${P}/elec-bateria-3.jpg`, `${P}/elec-faro-real-1.jpg`],
  carroceria: [`${A}/platiqueria_para_moto.webp`, `${P}/carr-mototaxi-1.jpg`, `${P}/carr-espejo-2.jpg`],
  accesorios: [`${P}/acc-herramienta-1.jpg`, `${P}/acc-casco-1.jpg`, `${P}/acc-candado-3.jpg`],
};

export function resolveProductImage(product: ProductImageCandidate): string {
  if (isCustomUploadedImage(product.imageUrl)) {
    return formatCustomUrl(product.imageUrl!);
  }

  const normalizedName = normalizeText(product.name);
  const combinedText = normalizeText(
    `${product.name || ""} ${product.description || ""}`,
  );
  const normalizedCategory = normalizeText(product.category);

  for (const rule of IMAGE_RULES) {
    if (rule.test(combinedText, normalizedCategory, normalizedName)) {
      return pickFromPool(rule.assets, product);
    }
  }

  if (normalizedCategory && CATEGORY_FALLBACKS[normalizedCategory]) {
    return pickFromPool(CATEGORY_FALLBACKS[normalizedCategory], product);
  }

  return `${P}/cilindro-piston.jpg`;
}
