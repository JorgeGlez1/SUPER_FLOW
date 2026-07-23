const bcrypt = require("bcryptjs");
const env = require("../config/env");
const { connectDatabase, disconnectDatabase } = require("../config/database");
const User = require("../models/User");
const logger = require("../utils/logger");

const demoUsers = [
  {
    nombre: "Administrador General",
    email: "admin@supportflow.com",
    password: "Admin123.",
    rol: "admin",
    departamento: "Sistemas"
  },
  {
    nombre: "Carlos Méndez",
    email: "carlos@supportflow.com",
    password: "Soporte123.",
    rol: "soporte",
    departamento: "Soporte"
  },
  {
    nombre: "Sofía Herrera",
    email: "sofia@supportflow.com",
    password: "Soporte123.",
    rol: "soporte",
    departamento: "Desarrollo"
  },
  {
    nombre: "Diego Castillo",
    email: "diego@supportflow.com",
    password: "Soporte123.",
    rol: "soporte",
    departamento: "Infraestructura"
  },
  {
    nombre: "Ana López",
    email: "usuario@supportflow.com",
    password: "Usuario123.",
    rol: "usuario",
    departamento: "Administración"
  },
  {
    nombre: "María Torres",
    email: "maria@correo.com",
    password: "Usuario123.",
    rol: "usuario",
    departamento: "Recursos Humanos"
  },
  {
    nombre: "Pedro Sánchez",
    email: "pedro@correo.com",
    password: "Usuario123.",
    rol: "usuario",
    estado: "inactivo",
    departamento: "Operaciones"
  }
];

async function seed() {
  await connectDatabase();
  logger.info("Sembrando usuarios de demostración...");

  for (const demoUser of demoUsers) {
    const passwordHash = await bcrypt.hash(demoUser.password, env.bcryptSaltRounds);
    await User.findOneAndUpdate(
      { email: demoUser.email },
      {
        nombre: demoUser.nombre,
        email: demoUser.email,
        passwordHash,
        rol: demoUser.rol,
        estado: demoUser.estado || "activo",
        departamento: demoUser.departamento
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    logger.info(`Usuario listo: ${demoUser.email} (${demoUser.rol})`);
  }

  logger.info("Semilla de usuarios completada.");
  await disconnectDatabase();
  process.exit(0);
}

seed().catch((error) => {
  logger.error("Error al sembrar usuarios:", error);
  process.exit(1);
});
