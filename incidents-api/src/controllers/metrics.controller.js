const asyncHandler = require("../utils/asyncHandler");
const metricsService = require("../services/metrics.service");
const performanceService = require("../services/performance.service");

const getSummary = asyncHandler(async (_req, res) => {
  const summary = await metricsService.getSummary();
  res.status(200).json({ success: true, data: summary });
});

const getPerformance = asyncHandler(async (_req, res) => {
  const summary = performanceService.getSummary();
  res.status(200).json({ success: true, data: summary });
});

module.exports = { getSummary, getPerformance };
