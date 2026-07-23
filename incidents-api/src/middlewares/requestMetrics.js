const performanceService = require("../services/performance.service");

function requestMetrics(req, res, next) {
  const startTime = process.hrtime.bigint();

  res.on("finish", () => {
    const endTime = process.hrtime.bigint();
    const latencyMs = Number(endTime - startTime) / 1e6;
    performanceService.recordRequest({
      method: req.method,
      path: req.route ? `${req.baseUrl}${req.route.path}` : req.originalUrl.split("?")[0],
      statusCode: res.statusCode,
      latencyMs,
      user: req.user ? req.user.email : "anónimo"
    });
  });

  next();
}

module.exports = requestMetrics;
