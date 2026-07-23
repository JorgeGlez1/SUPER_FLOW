const mongoose = require("mongoose");
const env = require("./env");
const logger = require("../utils/logger");

mongoose.connection.on("connected", () => {
  logger.info(`Conexión a MongoDB establecida (${mongoose.connection.name}).`);
});

mongoose.connection.on("error", (error) => {
  logger.error("Error en la conexión de MongoDB:", error.message);
});

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB se desconectó.");
});

async function connectDatabase() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 8000
  });
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.connection.close();
}

module.exports = { connectDatabase, disconnectDatabase };
