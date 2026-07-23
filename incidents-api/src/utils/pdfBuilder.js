const PDFDocument = require("pdfkit");

const BRAND_COLOR = "#3457d5";
const TEXT_COLOR = "#1c273a";
const MUTED_COLOR = "#6e7c91";

function drawHeader(doc, { titulo, subtitulo }) {
  const pageWidth = doc.page.width;

  doc.save();
  doc.roundedRect(40, 30, 30, 30, 6).fill(BRAND_COLOR);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(16).text("S", 40, 38, { width: 30, align: "center" });
  doc.restore();

  doc.fillColor(TEXT_COLOR).font("Helvetica-Bold").fontSize(14).text("SUPPORTFLOW", 80, 32);
  doc.fillColor(MUTED_COLOR).font("Helvetica").fontSize(8).text("Gestión de incidencias", 80, 50);

  doc.moveTo(40, 70).lineTo(pageWidth - 40, 70).lineWidth(1).strokeColor(BRAND_COLOR).stroke();

  doc.fillColor(TEXT_COLOR).font("Helvetica-Bold").fontSize(18).text(titulo, 40, 82);
  doc.fillColor(MUTED_COLOR).font("Helvetica").fontSize(9).text(subtitulo, 40, 104);
  doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, 40, 104, {
    width: pageWidth - 80,
    align: "right"
  });
}

function drawMetricBox(doc, x, y, width, label, value) {
  doc.save();
  doc.roundedRect(x, y, width, 40, 4).fill("#f4f7fc");
  doc.rect(x, y, 3, 40).fill(BRAND_COLOR);
  doc.fillColor(MUTED_COLOR).font("Helvetica").fontSize(7).text(label.toUpperCase(), x + 10, y + 8, { width: width - 16 });
  doc.fillColor(TEXT_COLOR).font("Helvetica-Bold").fontSize(15).text(String(value), x + 10, y + 20, { width: width - 16 });
  doc.restore();
}

function drawSummaryBoxes(doc, resumen, startY) {
  const pageWidth = doc.page.width;
  const usableWidth = pageWidth - 80;
  const gap = 8;
  const boxWidth = (usableWidth - gap * 3) / 4;

  drawMetricBox(doc, 40, startY, boxWidth, "Total", resumen.total);
  drawMetricBox(doc, 40 + boxWidth + gap, startY, boxWidth, "Pendientes", resumen.pendientes);
  drawMetricBox(doc, 40 + (boxWidth + gap) * 2, startY, boxWidth, "En proceso", resumen.enProceso);
  drawMetricBox(doc, 40 + (boxWidth + gap) * 3, startY, boxWidth, "Resueltas", resumen.resueltas);

  return startY + 55;
}

function drawStatusDistribution(doc, resumen, startY) {
  const items = [
    ["Pendientes", resumen.pendientes, "#f0a202"],
    ["En proceso", resumen.enProceso, "#3457d5"],
    ["Resueltas", resumen.resueltas, "#16a085"],
    ["Canceladas", resumen.canceladas, "#94a3b8"]
  ];
  const max = Math.max(...items.map((item) => item[1]), 1);

  doc.fillColor(TEXT_COLOR).font("Helvetica-Bold").fontSize(10).text("Distribución por estado", 40, startY);

  let y = startY + 16;
  items.forEach(([label, value, color]) => {
    doc.fillColor(MUTED_COLOR).font("Helvetica").fontSize(8).text(label, 40, y + 3, { width: 80 });
    doc.roundedRect(125, y, 220, 10, 3).fill("#e8edf5");
    const barWidth = Math.max(4, (220 * value) / max);
    doc.roundedRect(125, y, barWidth, 10, 3).fill(color);
    doc.fillColor(TEXT_COLOR).font("Helvetica-Bold").fontSize(8).text(String(value), 355, y + 1);
    y += 18;
  });

  return y + 10;
}

function drawTable(doc, incidents, startY) {
  const headers = ["Folio", "Título", "Categoría", "Prioridad", "Estado", "Asignado", "Fecha"];
  const columnWidths = [65, 200, 65, 55, 65, 100, 65];
  const startX = 40;
  let y = startY;

  function drawRowBackground(rowY, height, color) {
    doc.rect(startX, rowY, columnWidths.reduce((a, b) => a + b, 0), height).fill(color);
  }

  function drawHeaderRow() {
    drawRowBackground(y, 20, BRAND_COLOR);
    let x = startX;
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
    headers.forEach((header, index) => {
      doc.text(header, x + 4, y + 6, { width: columnWidths[index] - 8 });
      x += columnWidths[index];
    });
    y += 20;
  }

  drawHeaderRow();

  incidents.forEach((incident, rowIndex) => {
    if (y > doc.page.height - 80) {
      doc.addPage({ layout: "landscape", margin: 40 });
      y = 40;
      drawHeaderRow();
    }

    const rowHeight = 18;
    drawRowBackground(y, rowHeight, rowIndex % 2 === 0 ? "#ffffff" : "#f6f8fc");

    const values = [
      incident.folio,
      incident.titulo,
      incident.categoria,
      incident.prioridad,
      incident.estado,
      incident.asignadoA ? incident.asignadoA.nombre : "Sin asignar",
      new Date(incident.createdAt).toLocaleDateString("es-MX")
    ];

    let x = startX;
    doc.fillColor(TEXT_COLOR).font("Helvetica").fontSize(7);
    values.forEach((value, index) => {
      doc.text(String(value), x + 4, y + 5, { width: columnWidths[index] - 8, ellipsis: true });
      x += columnWidths[index];
    });

    y += rowHeight;
  });

  return y;
}

function drawFooter(doc) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    doc
      .fillColor(MUTED_COLOR)
      .font("Helvetica")
      .fontSize(7)
      .text(`SupportFlow · Reporte de incidencias · Página ${i + 1} de ${range.count}`, 40, pageHeight - 30, {
        width: pageWidth - 80,
        align: "center"
      });
  }
}

function buildIncidentReportPdf({ incidents, resumen, filtros }) {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 40, bufferPages: true });

  const subtitulo = `Periodo: ${filtros.from || "Inicio"} al ${filtros.to || "Actualidad"}`;
  drawHeader(doc, { titulo: "Reporte general de incidencias", subtitulo });

  const afterBoxesY = drawSummaryBoxes(doc, resumen, 130);
  const afterChartY = drawStatusDistribution(doc, resumen, afterBoxesY + 10);
  drawTable(doc, incidents, afterChartY + 10);

  drawFooter(doc);
  doc.end();

  return doc;
}

module.exports = { buildIncidentReportPdf };
