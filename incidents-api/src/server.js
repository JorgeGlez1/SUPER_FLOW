const env = require("./config/env");
const app = require("./app");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const logger = require("./utils/logger");

let server;

async function start() {
  try {
    await connectDatabase();
    server = app.listen(env.port, () => {
      logger.info(`incidents-api escuchando en el puerto ${env.port} (${env.nodeEnv}).`);
    });
  } catch (error) {
    logger.error("No fue posible iniciar incidents-api:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info(`Señal ${signal} recibida. Cerrando incidents-api...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      logger.info("incidents-api se detuvo correctamente.");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error("Promesa rechazada sin manejar:", reason);
});

start();
