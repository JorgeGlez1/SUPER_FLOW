const incidentRepository = require("../repositories/incident.repository");
const { toIncidentListDTO } = require("../dtos/incident.dto");
const env = require("../config/env");
const { buildIncidentReportPdf } = require("../utils/pdfBuilder");

async function generateIncidentReport({ from, to, estado, prioridad, categoria }) {
  const filter = {};
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
  }
  if (estado) filter.estado = estado;
  if (prioridad) filter.prioridad = prioridad;
  if (categoria) filter.categoria = categoria;

  const incidents = await incidentRepository.findAll({
    filter,
    skip: 0,
    limit: env.reportMaxRows,
    sort: { createdAt: -1 }
  });

  const data = toIncidentListDTO(incidents);

  const resumen = {
    total: data.length,
    pendientes: data.filter((i) => i.estado === "Pendiente").length,
    enProceso: data.filter((i) => i.estado === "En proceso").length,
    resueltas: data.filter((i) => i.estado === "Resuelta").length,
    canceladas: data.filter((i) => i.estado === "Cancelada").length,
    porPrioridad: {
      Baja: data.filter((i) => i.prioridad === "Baja").length,
      Media: data.filter((i) => i.prioridad === "Media").length,
      Alta: data.filter((i) => i.prioridad === "Alta").length,
      Crítica: data.filter((i) => i.prioridad === "Crítica").length
    }
  };

  return buildIncidentReportPdf({
    incidents: data,
    resumen,
    filtros: { from, to, estado, prioridad, categoria }
  });
}

module.exports = { generateIncidentReport };
