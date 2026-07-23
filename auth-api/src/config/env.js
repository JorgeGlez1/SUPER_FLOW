const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", "..", ".env") });

function requireEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`[auth-api] La variable de entorno "${name}" es obligatoria y no fue definida.`);
  }
  return value;
}

function parseOrigins(value) {
  if (!value) return [];
  return value.split(",").map((origin) => origin.trim()).filter(Boolean);
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 4001,
  mongoUri: requireEnv("MONGO_URI"),
  jwtSecret: requireEnv("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300
  },
  loginRateLimit: {
    windowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000,
    max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 10
  },
  metricsBufferSize: Number(process.env.METRICS_BUFFER_SIZE) || 200
};

module.exports = env;
