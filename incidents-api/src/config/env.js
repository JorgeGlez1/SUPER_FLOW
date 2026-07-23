const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", "..", ".env") });

function requireEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`[incidents-api] La variable de entorno "${name}" es obligatoria y no fue definida.`);
  }
  return value;
}

function parseOrigins(value) {
  if (!value) return [];
  return value.split(",").map((origin) => origin.trim()).filter(Boolean);
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 4002,
  mongoUri: requireEnv("MONGO_URI"),
  jwtSecret: requireEnv("JWT_SECRET"),
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300
  },
  metricsBufferSize: Number(process.env.METRICS_BUFFER_SIZE) || 200,
  reportMaxRows: Number(process.env.REPORT_MAX_ROWS) || 500
};

module.exports = env;
