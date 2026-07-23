const asyncHandler = require("../utils/asyncHandler");
const reportService = require("../services/report.service");

const downloadIncidentReport = asyncHandler(async (req, res) => {
  const { from, to, estado, prioridad, categoria } = req.query;
  const document = await reportService.generateIncidentReport({ from, to, estado, prioridad, categoria });

  const filename = `supportflow-reporte-incidencias-${new Date().toISOString().slice(0, 10)}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  document.pipe(res);
});

module.exports = { downloadIncidentReport };
