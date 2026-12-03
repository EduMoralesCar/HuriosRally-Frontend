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

interface ImageRule {
  test: (text: string, cat: string, name: string) => boolean;
  asset: string;
}

const P = "/assets/imgs/products";
const A = "/assets/imgs";

const IMAGE_RULES: ImageRule[] = [
  // Carroceria & chasis específicos con foto real existente
  {
    test: (_t, _c, n) => /\b(chasis|parador lateral)\b/.test(n) && n.includes("bross"),
    asset: `${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`,
  },
  {
    test: (_t, _c, n) =>
      n.includes("trapecio") || n.includes("basculante") || n.includes("brazo oscilante"),
    asset: `${A}/trapecio_bross.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("tubo de escape") || n.includes("silenciador"),
    asset: `${A}/tubo_de_escape.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("corona con ruster"),
    asset: `${A}/corona_con_ruster.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("guardafango"),
    asset: `${A}/guardafango_delantero.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("mascara"),
    asset: `${A}/mascara_invicta_moderna.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("asiento") && !n.includes("funda"),
    asset: `${A}/asiento_carguero.webp`,
  },
  {
    test: (_t, _c, n) =>
      (n.includes("tanque") || n.includes("tapa de tanque")) && !n.includes("colador"),
    asset: `${A}/tanque_carguero.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("plastiqueria"),
    asset: `${A}/platiqueria_para_moto.webp`,
  },
  {
    test: (_t, _c, n) => n.includes("tapa lateral"),
    asset: `${A}/tapa_lateral_bera.webp`,
  },

  // Accesorios específicos que podrían contener palabras compartidas
  {
    test: (_t, _c, n) => /\b(candado|manubrio|punos|soporte de celular|estribos|pedalines|pisadera|caballete|parador)\b/.test(n),
    asset: `${P}/candado-manubrio.svg`,
  },
  {
    test: (_t, _c, n) => /\b(casco|guantes|chaleco|rodilleras|coderas|pantalon y casaca)\b/.test(n),
    asset: `${P}/casco-guantes.svg`,
  },
  {
    test: (_t, _c, n) => /\b(herramientas|linterna|extintor|botiquin|triangulo|bomba de aire|compresor|cuerdas|red de carga|cubierta impermeable)\b/.test(n),
    asset: `${P}/herramientas-emergencia.svg`,
  },

  // Frenos (fotos Nano Banana)
  {
    test: (_t, _c, n) =>
      /\b(bomba de freno|bombin|cilindro maestro|manguera de freno|cable de freno|interruptor de luz de freno)\b/.test(n),
    asset: `${P}/bomba-freno-hidraulica.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(liquido de frenos|dot 3|dot 4|limpiador de frenos)\b/.test(n),
    asset: `${P}/liquido-frenos.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(zapata|zapatas|tambor de freno|campana de freno|kit de frenos|leva de freno|brazo regulador de freno|varilla de freno|pedal de freno|tuerca mariposa)\b/.test(n),
    asset: `${P}/zapatas-tambor-freno.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(disco de freno|pastillas de freno|mordaza|caliper|palanca de freno)\b/.test(n),
    asset: `${P}/disco-pastillas-freno.jpg`,
  },

  // Filtros (evaluar antes de motor/tanque para evitar colisiones por descripcion)
  {
    test: (_t, _c, n) =>
      /\b(filtro de aceite|filtro centrifugo|tapa de filtro centrifugo|filtro de gasolina|llave de combustible|malla colador|malla coladera|manguera de admision|manguera de gasolina|abrazaderas de manguera|respiradero|tapon de drenaje)\b/.test(n),
    asset: `${P}/filtro-aceite-gasolina.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(filtro de aire|caja de filtro|espuma para filtro|limpiador de filtros|aceite para filtro de aire)\b/.test(n),
    asset: `${A}/filtros_de_aire_universal.webp`,
  },

  // Lubricantes (evaluar antes de carburador/motor)
  {
    test: (_t, _c, n) =>
      /\b(spray|aerosol|aflojatodo|desengrasante|limpiador de cadenas|lubricante de cadena|limpia carburador|abrillantador)\b/.test(n),
    asset: `${P}/spray-limpiador-cadena.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(grasa|sellador|silicona|traba roscas)\b/.test(n),
    asset: `${P}/grasa-aditivos.svg`,
  },
  {
    test: (_t, c, n) =>
      c === "lubricantes" || /\b(aceite|valvulina|aditivo)\b/.test(n),
    asset: `${P}/aceite-motor-4t.svg`,
  },

  // Neumaticos y camaras (antes de electrico/valvulas)
  {
    test: (_t, _c, n) =>
      /\b(camara de aire|parches|vulcanizar|tubeless|cinta protectora|palancas desmontadoras)\b/.test(n),
    asset: `${P}/camara-parches.svg`,
  },
  {
    test: (_t, c, n) =>
      c === "neumaticos" || /\b(llanta|neumatico|rin)\b/.test(n),
    asset: `${A}/llanta.webp`,
  },

  // Motor (fotos Nano Banana)
  {
    test: (_t, _c, n) =>
      /\b(carburador|chicler|flotador de carburador|multiple de admision|manguito de carburador)\b/.test(n),
    asset: `${P}/carburador.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(cilindro|piston|anillos de piston|bulon)\b/.test(n) &&
      !n.includes("cilindro maestro"),
    asset: `${P}/cilindro-piston.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(culata|valvulas de admision|guias de valvula|resortes de valvula|balancin|balancines|arbol de levas|tapa de culata)\b/.test(n),
    asset: `${P}/culata-valvulas.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(ciguenal|biela|volante magnetico)\b/.test(n) &&
      !n.includes("reten de ciguenal"),
    asset: `${P}/ciguenal-biela.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(empaquetadura|empaques|reten|retenes|arandelas|tacos de soporte)\b/.test(n) &&
      !n.includes("horquilla"),
    asset: `${P}/empaques-retenes.jpg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(carter|bomba de aceite|cadena de distribucion|tensor de cadena de distribucion|pedal de arranque)\b/.test(n),
    asset: `${P}/carter-bomba-aceite.jpg`,
  },

  // Electrico
  {
    test: (_t, _c, n) =>
      /\b(bateria|cargador de bateria|regulador rectificador|rele de arranque|solenoide|arrancador electrico)\b/.test(n),
    asset: `${P}/bateria-12v-gel.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(bujia|estator|magneto|bobina|pickup|cdi)\b/.test(n),
    asset: `${P}/bujia-bobina-estator.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(faro|farola|foco|direccionales|luz de stop|claxon|switch de luces)\b/.test(n),
    asset: `${P}/faro-led-electrico.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(arnes|chapa de contacto|fusibles|interruptor de arranque|alarma antirrobo|cargador usb|parlante bluetooth)\b/.test(n),
    asset: `${P}/arnes-controles.svg`,
  },

  // Transmision
  {
    test: (_t, _c, n) => /\b(embrague)\b/.test(n),
    asset: `${P}/discos-embrague.svg`,
  },
  {
    test: (_t, _c, n) => /\b(cruceta|cardan|semieje|palier)\b/.test(n),
    asset: `${P}/cruceta-cardan-palier.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(diferencial|caja de cambios|corona y pinon|engranaje|horquilla de cambios|palanca de cambios|eje primario|eje secundario)\b/.test(n),
    asset: `${P}/diferencial-engranajes.svg`,
  },
  {
    test: (_t, _c, n) =>
      /\b(kit de arrastre|cadena|catalina|pinon|eslabon|guardacadena|tensor de cadena)\b/.test(n),
    asset: `${P}/kit-arrastre-cadena.svg`,
  },

  // Suspension y direccion
  {
    test: (_t, _c, n) =>
      /\b(amortiguador|amortiguadores|horquilla|barras de horquilla|guardapolvos|resortes de amortiguador|topes de suspension)\b/.test(n),
    asset: `${P}/amortiguador-horquilla.svg`,
  },
  {
    test: (_t, c, n) =>
      c === "suspension" ||
      /\b(rodamiento|rodamientos|eje|bocinas|bujes|mesa de direccion|tijera|barra de direccion|barra estabilizadora|brazo de suspension|terminal de direccion)\b/.test(n),
    asset: `${P}/rodamientos-ejes.svg`,
  },

  // Carroceria restante
  {
    test: (_t, c, n) =>
      c === "carroceria" ||
      /\b(parabrisas|espejo|espejos|baul|caja de carga|capota|puerta de lona|cortina|parrilla|defensa|protector de motor|carenado|cola trasera|estructura de techo|funda de asiento)\b/.test(n),
    asset: `${P}/parabrisas-espejos-baul.svg`,
  },
];

const CATEGORY_FALLBACKS: Record<string, string> = {
  motor: `${P}/cilindro-piston.jpg`,
  frenos: `${P}/disco-pastillas-freno.jpg`,
  transmision: `${P}/kit-arrastre-cadena.svg`,
  neumaticos: `${A}/llanta.webp`,
  lubricantes: `${P}/aceite-motor-4t.svg`,
  filtros: `${A}/filtros_de_aire_universal.webp`,
  suspension: `${P}/amortiguador-horquilla.svg`,
  chasis: `${A}/CHASIS_BROSS_S_TRAPECIO_EJE_Y_PARADOR_LATERAL.webp`,
  electrico: `${P}/bujia-bobina-estator.svg`,
  carroceria: `${P}/parabrisas-espejos-baul.svg`,
  accesorios: `${P}/candado-manubrio.svg`,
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
      return rule.asset;
    }
  }

  if (normalizedCategory && CATEGORY_FALLBACKS[normalizedCategory]) {
    return CATEGORY_FALLBACKS[normalizedCategory];
  }

  return `${P}/cilindro-piston.jpg`;
}
