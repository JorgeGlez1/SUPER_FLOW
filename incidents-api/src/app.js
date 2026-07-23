const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoSanitize = require("express-mongo-sanitize");

const env = require("./config/env");
const routes = require("./routes");
const requestMetrics = require("./middlewares/requestMetrics");
const { generalLimiter } = require("./middlewares/rateLimiters");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (env.nodeEnv !== "production") return callback(null, true);
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origen no permitido por la política de CORS."));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(mongoSanitize());

if (env.nodeEnv !== "test") {
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
}

app.use(requestMetrics);
app.use(generalLimiter);

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
