const { Router } = require("express");
const metricsController = require("../controllers/metrics.controller");
const authenticate = require("../middlewares/authenticate");
const authorize = require("../middlewares/authorize");

const router = Router();

router.get("/resumen", authenticate, authorize("admin", "soporte"), metricsController.getSummary);
router.get("/rendimiento", authenticate, authorize("admin"), metricsController.getPerformance);

module.exports = router;
