const { Router } = require("express");
const incidentRoutes = require("./incident.routes");
const metricsRoutes = require("./metrics.routes");
const reportRoutes = require("./report.routes");

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "incidents-api operativa.",
    timestamp: new Date().toISOString()
  });
});

router.use("/incidencias", incidentRoutes);
router.use("/metricas", metricsRoutes);
router.use("/reportes", reportRoutes);

module.exports = router;
