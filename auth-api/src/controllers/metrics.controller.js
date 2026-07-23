const asyncHandler = require("../utils/asyncHandler");
const metricsService = require("../services/metrics.service");

const getPerformance = asyncHandler(async (_req, res) => {
  const summary = metricsService.getSummary();
  res.status(200).json({ success: true, data: summary });
});

module.exports = { getPerformance };
