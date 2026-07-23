const { Router } = require("express");
const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const metricsRoutes = require("./metrics.routes");

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "auth-api operativa.",
    timestamp: new Date().toISOString()
  });
});

router.use("/auth", authRoutes);
router.use("/usuarios", userRoutes);
router.use("/metricas", metricsRoutes);

module.exports = router;
