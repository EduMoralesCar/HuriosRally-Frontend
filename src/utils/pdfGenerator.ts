import jsPDF from "jspdf";

const PAGE = {
    margin: 10,
    contentX: 15,
    contentRight: 195,
    contentWidth: 180,
    footerY: 275,
};

function drawPageFrame(doc: jsPDF) {
    doc.setDrawColor(30, 30, 30);
    doc.setLineWidth(0.8);
    doc.rect(PAGE.margin, PAGE.margin, 190, 277);
}

function getWrappedLines(doc: jsPDF, text: string, maxWidth: number): string[] {
    const value = text?.toString().trim() || "---";
    return doc.splitTextToSize(value, maxWidth) as string[];
}

function drawWrappedText(
    doc: jsPDF,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight = 4.5,
    options: { align?: "left" | "center" | "right"; maxLines?: number } = {}
) {
    const lines = getWrappedLines(doc, text, maxWidth).slice(0, options.maxLines);
    lines.forEach((line, index) => {
        doc.text(line, x, y + index * lineHeight, { align: options.align || "left" });
    });
    return Math.max(lines.length, 1) * lineHeight;
}

function drawCenteredFitText(
    doc: jsPDF,
    text: string,
    centerX: number,
    y: number,
    maxWidth: number,
    maxLines: number,
    fontSize: number,
    minFontSize = 7,
    lineHeight = 4.2
) {
    let size = fontSize;
    let lines: string[] = [];

    do {
        doc.setFontSize(size);
        lines = getWrappedLines(doc, text, maxWidth);
        size -= 0.5;
    } while (lines.length > maxLines && size >= minFontSize);

    lines.slice(0, maxLines).forEach((line, index) => {
        doc.text(line, centerX, y + index * lineHeight, { align: "center" });
    });
}

function drawLabelValue(
    doc: jsPDF,
    label: string,
    value: string,
    y: number,
    labelX = 18,
    valueX = 48,
    valueWidth = 142
) {
    doc.setFont("helvetica", "bold");
    doc.text(label, labelX, y);
    doc.setFont("helvetica", "normal");
    return drawWrappedText(doc, value || "---", valueX, y, valueWidth, 4.6);
}

function safePdfFilename(value: string) {
    return value.replace(/[\\/:*?"<>|]/g, "_");
}

interface SaleItem {
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

interface BoletaData {
    boletaNumber: string;
    date: string;
    clientName: string;
    clientDNI: string;
    items: SaleItem[];
    subtotal: number;
    igv: number;
    total: number;
    paymentMethod: string;
    deliveryMethod: string;
}

interface FacturaData {
    facturaNumber: string;
    date: string;
    clientName: string;
    clientRUC: string;
    clientAddress: string;
    items: SaleItem[];
    subtotal: number;
    anticipos: number;
    descuentos: number;
    valorVenta: number;
    isc: number;
    igv: number;
    total: number;
    paymentMethod: string;
    deliveryMethod: string;
}

function safeNumber(value: unknown, fallback = 0): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function safeText(value: unknown, fallback = '---'): string {
    if (value === null || value === undefined) return fallback;
    const trimmed = String(value).trim();
    return trimmed || fallback;
}

// Función auxiliar para convertir imagen a base64
async function getLogoBase64(): Promise<string | null> {
    try {
        const response = await fetch('/assets/imgs/Logo_Mejorado.png');
        if (!response.ok) return null;
        const originalBlob = await response.blob();
        const pngBlob = new Blob([originalBlob], { type: 'image/png' });
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(pngBlob);
        });
    } catch (e) {
        console.error('Error cargando logo:', e);
        return null;
    }
}

function convertirGrupoMenorMil(n: number): string {
    const unidades = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
    const decenas = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    const especiales = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
    const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

    if (n === 0) return '';
    if (n === 100) return 'CIEN';

    let out = '';
    const c = Math.floor(n / 100);
    if (c > 0) out += centenas[c] + ' ';

    const du = n % 100;
    if (du >= 10 && du < 20) {
        out += especiales[du - 10];
    } else if (du > 20 && du < 30) {
        out += 'VEINTI' + unidades[du % 10];
    } else {
        const d = Math.floor(du / 10);
        const u = du % 10;
        if (d > 0) out += decenas[d] + (u > 0 ? ' Y ' : '');
        if (u > 0) out += unidades[u];
    }
    return out.trim();
}

// Función para convertir número a texto en español (hasta 999,999.99)
function numeroALetras(num: number): string {
    const valor = Math.max(0, safeNumber(num, 0));
    const entero = Math.floor(valor);
    const decimales = Math.round((valor - entero) * 100);
    const sufijo = `CON ${decimales.toString().padStart(2, '0')}/100 SOLES`;

    if (entero === 0) return `CERO ${sufijo}`;
    if (entero > 999999) return `${entero} ${sufijo}`;

    const miles = Math.floor(entero / 1000);
    const resto = entero % 1000;
    const partes: string[] = [];

    if (miles === 1) {
        partes.push('MIL');
    } else if (miles > 1) {
        const milesTexto = convertirGrupoMenorMil(miles).replace(/\bUNO$/, 'UN');
        partes.push(`${milesTexto} MIL`);
    }

    if (resto > 0) {
        partes.push(convertirGrupoMenorMil(resto));
    }

    return `${partes.join(' ').trim()} ${sufijo}`;
}

export async function generateBoletaPDF(data: BoletaData) {
    const doc = new jsPDF();
    
    // Borde exterior del documento
    drawPageFrame(doc);
    
    // Agregar logo
    const logoBase64 = await getLogoBase64();
    if (logoBase64) {
        try {
            doc.addImage(logoBase64, 'PNG', 15, 15, 25, 25, undefined, 'FAST');
        } catch (e) {
            console.error('Error agregando logo:', e);
        }
    }
    
    // Encabezado principal
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("HURIOS RALLY E.I.R.L.", 82, 24, { align: "center" });
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Av. 22 de Agosto 1012, Comas 15312", 82, 31, { align: "center" });
    doc.text("Telf: 978 451 154", 82, 36, { align: "center" });
    
    // Cuadro RUC y Boleta (más grande y destacado)
    const voucherBox = { x: 138, y: 15, w: 57, h: 34 };
    doc.setLineWidth(1.1);
    doc.rect(voucherBox.x, voucherBox.y, voucherBox.w, voucherBox.h);
    doc.line(voucherBox.x, voucherBox.y + 9, voucherBox.x + voucherBox.w, voucherBox.y + 9);
    doc.line(voucherBox.x, voucherBox.y + 23, voucherBox.x + voucherBox.w, voucherBox.y + 23);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("RUC: 20492248933", voucherBox.x + voucherBox.w / 2, 21, { align: "center" });
    doc.setFontSize(9);
    doc.text("BOLETA DE VENTA", voucherBox.x + voucherBox.w / 2, 29, { align: "center" });
    doc.text("ELECTRÓNICA", voucherBox.x + voucherBox.w / 2, 34, { align: "center" });
    doc.setFont("helvetica", "bold");
    drawCenteredFitText(
        doc,
        `N° ${data.boletaNumber}`,
        voucherBox.x + voucherBox.w / 2,
        43,
        voucherBox.w - 8,
        2,
        9
    );
    
    // Línea separadora
    doc.setLineWidth(0.5);
    doc.line(PAGE.contentX, 54, PAGE.contentRight, 54);
    
    // Información del cliente
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("DATOS DEL CLIENTE", PAGE.contentX, 62);

    doc.setFontSize(9);
    let detailsY = 69;
    detailsY += drawLabelValue(doc, "Cliente:", data.clientName || "---", detailsY, 18, 48, 142);
    detailsY += 1;
    detailsY += drawLabelValue(doc, "DNI:", data.clientDNI, detailsY, 18, 48, 70);
    
    // Línea separadora
    detailsY += 1;
    doc.line(PAGE.contentX, detailsY, PAGE.contentRight, detailsY);
    
    // Observaciones
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("OBSERVACIONES", PAGE.contentX, detailsY + 8);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    let obsY = detailsY + 15;
    obsY += drawLabelValue(doc, "Fecha:", data.date, obsY, 20, 50, 55);
    obsY += drawLabelValue(doc, "Pago:", data.paymentMethod, obsY, 20, 50, 55);
    obsY += drawLabelValue(doc, "Entrega:", data.deliveryMethod, obsY, 20, 50, 125);
    
    // Línea separadora
    doc.setLineWidth(0.5);
    obsY += 1;
    doc.line(PAGE.contentX, obsY, PAGE.contentRight, obsY);
    
    // Tabla de productos - Cabecera
    const startY = obsY + 9;
    doc.setFillColor(240, 240, 240);
    doc.rect(PAGE.contentX, startY - 5, PAGE.contentWidth, 8, 'F');
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Cant.", 20, startY);
    doc.text("U.M.", 39, startY);
    doc.text("Descripción", 61, startY);
    doc.text("P. unit.", 153, startY, { align: "right" });
    doc.text("Importe", 190, startY, { align: "right" });
    
    doc.setLineWidth(0.3);
    doc.line(PAGE.contentX, startY + 2, PAGE.contentRight, startY + 2);
    
    const safeItems = Array.isArray(data.items) ? data.items : [];
    const safeTotal = safeNumber(data.total, 0);

    // Items de productos
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    let currentY = startY + 10;
    safeItems.forEach((item, index) => {
        const itemName = safeText(item.name, "Repuesto");
        const qty = safeNumber(item.quantity, 1);
        const unitPrice = safeNumber(item.unitPrice, 0);
        const rowTotal = safeNumber(item.total, qty * unitPrice);
        const descriptionLines = getWrappedLines(doc, itemName, 82).slice(0, 3);
        const rowHeight = Math.max(8, descriptionLines.length * 4.4 + 3);

        if (currentY + rowHeight > 230) {
            doc.addPage();
            drawPageFrame(doc);
            currentY = 24;
        }
        
        // Fondo alternado para mejor legibilidad
        if (index % 2 === 1) {
            doc.setFillColor(250, 250, 250);
            doc.rect(PAGE.contentX, currentY - 5, PAGE.contentWidth, rowHeight, 'F');
        }
        
        doc.text(qty.toString(), 20, currentY);
        doc.text("UND", 39, currentY);
        descriptionLines.forEach((line, lineIndex) => {
            doc.text(line, 61, currentY + lineIndex * 4.4);
        });
        doc.text(`S/ ${unitPrice.toFixed(2)}`, 153, currentY, { align: "right" });
        doc.text(`S/ ${rowTotal.toFixed(2)}`, 190, currentY, { align: "right" });
        currentY += rowHeight;
    });
    
    // Línea separadora antes de totales
    currentY += 5;
    doc.setLineWidth(0.5);
    doc.line(PAGE.contentX, currentY, PAGE.contentRight, currentY);
    
    // Totales
    currentY += 10;
    const baseImponible = safeTotal / 1.18;
    const igvCalculado = safeTotal - baseImponible;
    
    // SON en letras
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("SON:", PAGE.contentX, currentY);
    doc.setFont("helvetica", "normal");
    const sonTexto = numeroALetras(safeTotal);
    drawWrappedText(doc, sonTexto, 28, currentY, 95, 4.4, { maxLines: 2 });
    
    // Cuadro de totales
    const totalsStartY = currentY + 5;
    doc.setLineWidth(0.3);
    doc.rect(130, totalsStartY, 65, 25);
    
    doc.setFontSize(9);
    doc.text("O.P. GRAVADA (S/)", 135, totalsStartY + 6);
    doc.text(`S/ ${baseImponible.toFixed(2)}`, 188, totalsStartY + 6, { align: "right" });
    
    doc.line(130, totalsStartY + 8, 195, totalsStartY + 8);
    
    doc.text("TOTAL IGV (S/)", 135, totalsStartY + 14);
    doc.text(`S/ ${igvCalculado.toFixed(2)}`, 188, totalsStartY + 14, { align: "right" });
    
    doc.line(130, totalsStartY + 16, 195, totalsStartY + 16);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("IMPORTE TOTAL (S/)", 135, totalsStartY + 22);
    doc.text(`S/ ${safeTotal.toFixed(2)}`, 188, totalsStartY + 22, { align: "right" });
    
    // Pie de página
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text("Gracias por su preferencia", 105, PAGE.footerY, { align: "center" });
    
    // Descargar
    doc.save(`Boleta_${safePdfFilename(safeText(data.boletaNumber, 'B001'))}.pdf`);
}

export async function generateFacturaPDF(data: FacturaData) {
    const doc = new jsPDF();
    
    // Borde exterior del documento
    drawPageFrame(doc);
    
    // Agregar logo
    const logoBase64 = await getLogoBase64();
    if (logoBase64) {
        try {
            doc.addImage(logoBase64, 'PNG', 15, 15, 25, 25, undefined, 'FAST');
        } catch (e) {
            console.error('Error agregando logo:', e);
        }
    }
    
    // Encabezado principal
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("HURIOS RALLY E.I.R.L.", 50, 25);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Av. 22 de Agosto 1012, Comas 15312", 15, 31);
    doc.text("Telf: 978 451 154", 15, 36);
    
    // Cuadro RUC y Factura (más grande y destacado)
    const voucherBox = { x: 138, y: 15, w: 57, h: 34 };
    doc.setLineWidth(1.1);
    doc.rect(voucherBox.x, voucherBox.y, voucherBox.w, voucherBox.h);
    doc.line(voucherBox.x, voucherBox.y + 9, voucherBox.x + voucherBox.w, voucherBox.y + 9);
    doc.line(voucherBox.x, voucherBox.y + 23, voucherBox.x + voucherBox.w, voucherBox.y + 23);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("FACTURA ELECTRÓNICA", voucherBox.x + voucherBox.w / 2, 21, { align: "center" });
    doc.setFontSize(9);
    doc.text("RUC: 20492248933", voucherBox.x + voucherBox.w / 2, 29, { align: "center" });
    doc.setFont("helvetica", "bold");
    drawCenteredFitText(
        doc,
        data.facturaNumber,
        voucherBox.x + voucherBox.w / 2,
        41,
        voucherBox.w - 8,
        2,
        9
    );
    
    // Línea separadora
    doc.setLineWidth(0.5);
    doc.line(15, 50, 195, 50);
    
    // Información de emisión
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    let infoY = 57;
    
    doc.setFont("helvetica", "bold");
    doc.text("Fecha de emisión:", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(safeText(data.date), 55, infoY);
    
    doc.setFont("helvetica", "bold");
    doc.text("Forma de pago:", 120, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(safeText(data.paymentMethod), 160, infoY);
    
    infoY += 6;
    doc.setFont("helvetica", "bold");
    doc.text("Señor(es):", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(safeText(data.clientName).substring(0, 60), 55, infoY);
    
    infoY += 6;
    doc.setFont("helvetica", "bold");
    doc.text("RUC:", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(safeText(data.clientRUC), 55, infoY);
    
    infoY += 6;
    doc.setFont("helvetica", "bold");
    doc.text("Dirección del cliente:", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(safeText(data.clientAddress, "Lima, Perú").substring(0, 60), 55, infoY);
    
    infoY += 6;
    doc.setFont("helvetica", "bold");
    doc.text("Tipo de moneda:", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text("SOLES", 55, infoY);
    
    infoY += 6;
    doc.setFont("helvetica", "bold");
    doc.text("Observación:", 15, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(`Método de entrega: ${safeText(data.deliveryMethod)}`, 55, infoY);
    
    // Línea separadora
    infoY += 4;
    doc.setLineWidth(0.5);
    doc.line(15, infoY, 195, infoY);
    
    // Tabla de productos - Cabecera
    const startY = infoY + 8;
    doc.setFillColor(240, 240, 240);
    doc.rect(15, startY - 5, 180, 8, 'F');
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Cantidad", 20, startY);
    doc.text("Unidad de", 48, startY);
    doc.text("medida", 48, startY + 3);
    doc.text("Descripción", 95, startY, { align: "center" });
    doc.text("Valor unitario", 178, startY, { align: "right" });
    
    doc.setLineWidth(0.3);
    doc.line(15, startY + 5, 195, startY + 5);
    
    const safeItems = Array.isArray(data.items) ? data.items : [];
    const safeSubtotal = safeNumber(data.subtotal, 0);
    const safeAnticipos = safeNumber(data.anticipos, 0);
    const safeDescuentos = safeNumber(data.descuentos, 0);
    const safeIsc = safeNumber(data.isc, 0);
    const safeTotal = safeNumber(data.total, 0);

    // Items de productos
    doc.setFont("helvetica", "normal");
    let currentY = startY + 13;
    safeItems.forEach((item, index) => {
        if (currentY > 215) {
            doc.addPage();
            drawPageFrame(doc);
            currentY = 20;
        }
        
        // Fondo alternado
        if (index % 2 === 1) {
            doc.setFillColor(250, 250, 250);
            doc.rect(15, currentY - 4, 180, 7, 'F');
        }
        
        const qty = safeNumber(item.quantity, 1);
        const unitPrice = safeNumber(item.unitPrice, 0);
        const itemName = safeText(item.name, "Repuesto").substring(0, 40);

        doc.text(qty.toString(), 20, currentY);
        doc.text("UND", 48, currentY);
        doc.text(itemName, 75, currentY);
        doc.text(`S/ ${unitPrice.toFixed(2)}`, 178, currentY, { align: "right" });
        currentY += 7;
    });
    
    // Línea separadora antes de totales
    currentY += 5;
    doc.setLineWidth(0.5);
    doc.line(15, currentY, 195, currentY);
    
    // Totales
    currentY = Math.max(currentY + 10, 215);
    
    const baseImponible = safeTotal / 1.18;
    const igvCalculado = safeTotal - baseImponible;
    
    // SON en letras
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("SON:", 15, currentY);
    doc.setFont("helvetica", "normal");
    const sonTexto = numeroALetras(safeTotal);
    drawWrappedText(doc, sonTexto, 28, currentY, 92, 4.4, { maxLines: 2 });
    
    // Cuadro de totales
    const totalsX = 125;
    const labelsX = 130;
    const valuesX = 188;
    
    doc.setLineWidth(0.3);
    doc.rect(totalsX, currentY + 5, 70, 45);
    
    let totalsY = currentY + 11;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    
    doc.text("Sub total en ventas", labelsX, totalsY);
    doc.text(`S/ ${safeSubtotal.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    totalsY += 6;
    doc.text("Anticipos", labelsX, totalsY);
    doc.text(`S/ ${safeAnticipos.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    totalsY += 6;
    doc.text("Descuentos", labelsX, totalsY);
    doc.text(`S/ ${safeDescuentos.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    doc.line(totalsX, totalsY + 2, totalsX + 70, totalsY + 2);
    
    totalsY += 6;
    doc.text("Valor total de venta", labelsX, totalsY);
    doc.text(`S/ ${baseImponible.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    totalsY += 6;
    doc.text("ISC", labelsX, totalsY);
    doc.text(`S/ ${safeIsc.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    totalsY += 6;
    doc.text("IGV", labelsX, totalsY);
    doc.text(`S/ ${igvCalculado.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    doc.line(totalsX, totalsY + 2, totalsX + 70, totalsY + 2);
    
    totalsY += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Importe Total", labelsX, totalsY);
    doc.text(`S/ ${safeTotal.toFixed(2)}`, valuesX, totalsY, { align: "right" });
    
    // Pie de página
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text("Gracias por su preferencia", 105, 275, { align: "center" });
    
    // Descargar
    doc.save(`Factura_${safePdfFilename(safeText(data.facturaNumber, 'F001'))}.pdf`);
}

export interface PrintableSaleInput {
    id: number;
    fullName?: string;
    documentType?: string;
    dni?: string;
    companyName?: string;
    ruc?: string;
    companyAddress?: string;
    deliveryMethod?: string;
    paymentMethod?: string;
    subtotal?: number;
    total?: number;
    createdAt?: string;
    items?: Array<{
        id: number;
        quantity: number;
        unitPrice: number;
        subtotal?: number;
        product?: { id?: number; name?: string };
    }>;
}

export async function downloadSaleReceiptPDF(sale: PrintableSaleInput) {
    const rawTotal = safeNumber(sale.total, 0);
    const rawSubtotal = safeNumber(sale.subtotal, rawTotal);

    const mappedItems: SaleItem[] =
        sale.items && sale.items.length > 0
            ? sale.items.map((item) => {
                  const qty = safeNumber(item.quantity, 1);
                  const unit = safeNumber(item.unitPrice, 0);
                  return {
                      name: safeText(item.product?.name, `Repuesto #${item.id}`),
                      quantity: qty,
                      unitPrice: unit,
                      total: safeNumber(item.subtotal, qty * unit),
                  };
              })
            : [
                  {
                      name: "Compra de repuestos según comprobante",
                      quantity: 1,
                      unitPrice: rawTotal,
                      total: rawTotal,
                  },
              ];

    const dateObj = sale.createdAt ? new Date(sale.createdAt) : new Date();
    const formattedDate = Number.isNaN(dateObj.getTime())
        ? new Date().toLocaleDateString("es-PE")
        : dateObj.toLocaleDateString("es-PE");

    const paymentMethodLabel = (sale.paymentMethod || "").toLowerCase().includes("yape")
        ? "Yape"
        : "Tarjeta";

    const deliveryMethodLabel =
        sale.deliveryMethod === "pickup" ? "Recojo en tienda" : "Entrega a domicilio";

    const baseImponible = rawTotal / 1.18;
    const igvCalculado = rawTotal - baseImponible;
    const paddedId = String(sale.id).padStart(5, "0");

    if ((sale.documentType || "").toLowerCase() === "dni") {
        await generateBoletaPDF({
            boletaNumber: `B001-${paddedId}`,
            date: formattedDate,
            clientName: safeText(sale.fullName, "Cliente"),
            clientDNI: safeText(sale.dni, "---"),
            items: mappedItems,
            subtotal: rawSubtotal,
            igv: igvCalculado,
            total: rawTotal,
            paymentMethod: paymentMethodLabel,
            deliveryMethod: deliveryMethodLabel,
        });
        return;
    }

    await generateFacturaPDF({
        facturaNumber: `F001-${paddedId}`,
        date: formattedDate,
        clientName: safeText(sale.companyName || sale.fullName, "Cliente"),
        clientRUC: safeText(sale.ruc, "---"),
        clientAddress: safeText(sale.companyAddress, "Lima, Perú"),
        items: mappedItems,
        subtotal: rawSubtotal,
        anticipos: 0,
        descuentos: 0,
        valorVenta: baseImponible,
        isc: 0,
        igv: igvCalculado,
        total: rawTotal,
        paymentMethod: paymentMethodLabel,
        deliveryMethod: deliveryMethodLabel,
    });
}
