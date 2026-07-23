const mongoose = require("mongoose");

require("../config/env");
const { connectDatabase, disconnectDatabase } = require("../config/database");
const Incident = require("../models/Incident");
const Counter = require("../models/Counter");
const logger = require("../utils/logger");

const DEMO_EMAILS = {
  admin: "admin@supportflow.com",
  carlos: "carlos@supportflow.com",
  sofia: "sofia@supportflow.com",
  diego: "diego@supportflow.com",
  ana: "usuario@supportflow.com",
  maria: "maria@correo.com",
  pedro: "pedro@correo.com"
};

async function fetchAuthUsers() {
  const authMongoUri = process.env.AUTH_MONGO_URI;
  if (!authMongoUri) {
    logger.warn(
      'AUTH_MONGO_URI no está definida: se usarán identificadores generados localmente y las incidencias ' +
        'de ejemplo podrían no vincularse con las cuentas reales de auth-api. Ejecuta primero "npm run seed" ' +
        "en auth-api y define AUTH_MONGO_URI en incidents-api/.env para un vínculo exacto."
    );
    return {};
  }

  const connection = await mongoose.createConnection(authMongoUri).asPromise();
  const User = connection.model(
    "User",
    new mongoose.Schema({ nombre: String, email: String, rol: String }, { strict: false })
  );
  const users = await User.find({ email: { $in: Object.values(DEMO_EMAILS) } }).lean();
  await connection.close();

  const byEmail = {};
  users.forEach((user) => {
    byEmail[user.email] = { id: String(user._id), nombre: user.nombre, email: user.email };
  });
  return byEmail;
}

function fallbackParticipant(email, nombre) {
  return { id: new mongoose.Types.ObjectId().toString(), nombre, email };
}

async function seed() {
  await connectDatabase();
  const usersByEmail = await fetchAuthUsers();
  const participant = (email, nombre) => usersByEmail[email] || fallbackParticipant(email, nombre);

  const admin = participant(DEMO_EMAILS.admin, "Administrador General");
  const carlos = participant(DEMO_EMAILS.carlos, "Carlos Méndez");
  const sofia = participant(DEMO_EMAILS.sofia, "Sofía Herrera");
  const diego = participant(DEMO_EMAILS.diego, "Diego Castillo");
  const ana = participant(DEMO_EMAILS.ana, "Ana López");
  const maria = participant(DEMO_EMAILS.maria, "María Torres");
  const pedro = participant(DEMO_EMAILS.pedro, "Pedro Sánchez");

  logger.info("Eliminando incidencias de ejemplo previas...");
  await Incident.deleteMany({ folio: { $regex: /^INC-DEMO-/ } });
  await Counter.deleteOne({ _id: "incidencia_demo" });

  const demoIncidents = [
    { titulo: "No es posible acceder al sistema", descripcion: "El usuario recibe un mensaje de credenciales inválidas al intentar ingresar.", categoria: "Acceso", prioridad: "Alta", estado: "En proceso", creador: ana, asignado: carlos, diasAtras: 20 },
    { titulo: "Falla de conexión en laboratorio", descripcion: "Varios equipos no tienen acceso a internet desde primera hora de la mañana.", categoria: "Red", prioridad: "Crítica", estado: "Pendiente", creador: maria, asignado: null, diasAtras: 19 },
    { titulo: "Actualización de software pendiente", descripcion: "Se requiere actualizar el navegador de quince equipos del laboratorio principal.", categoria: "Software", prioridad: "Media", estado: "Resuelta", creador: maria, asignado: sofia, diasAtras: 18, horasResolucion: 18 },
    { titulo: "Teclado con teclas dañadas", descripcion: "El teclado del equipo veinticuatro presenta fallas en varias teclas numéricas.", categoria: "Hardware", prioridad: "Baja", estado: "Resuelta", creador: pedro, asignado: carlos, diasAtras: 17, horasResolucion: 6 },
    { titulo: "Error al generar reporte", descripcion: "El módulo administrativo no genera correctamente el archivo PDF de cierre mensual.", categoria: "Software", prioridad: "Alta", estado: "En proceso", creador: ana, asignado: sofia, diasAtras: 16 },
    { titulo: "Solicitud de nueva cuenta", descripcion: "Se solicita una cuenta institucional para un nuevo colaborador del área administrativa.", categoria: "Acceso", prioridad: "Media", estado: "Pendiente", creador: pedro, asignado: null, diasAtras: 15 },
    { titulo: "Monitor sin imagen", descripcion: "El monitor del cubículo siete enciende pero no muestra ninguna señal de video.", categoria: "Hardware", prioridad: "Alta", estado: "En proceso", creador: maria, asignado: carlos, diasAtras: 14 },
    { titulo: "Servidor de archivos lento", descripcion: "La transferencia de documentos hacia el servidor tarda más de lo habitual.", categoria: "Red", prioridad: "Crítica", estado: "Resuelta", creador: pedro, asignado: diego, diasAtras: 13, horasResolucion: 9 },
    { titulo: "Licencia de aplicación vencida", descripcion: "La herramienta de diseño gráfico solicita la renovación de su licencia corporativa.", categoria: "Software", prioridad: "Media", estado: "Pendiente", creador: ana, asignado: sofia, diasAtras: 12 },
    { titulo: "Impresora no detectada", descripcion: "El equipo del área administrativa no logra reconocer la impresora de red compartida.", categoria: "Hardware", prioridad: "Media", estado: "Resuelta", creador: maria, asignado: carlos, diasAtras: 11, horasResolucion: 5 },
    { titulo: "Bloqueo de cuenta por intentos", descripcion: "La cuenta quedó bloqueada después de varios intentos de acceso incorrectos.", categoria: "Acceso", prioridad: "Alta", estado: "Resuelta", creador: pedro, asignado: diego, diasAtras: 10, horasResolucion: 2 },
    { titulo: "Intermitencia en WiFi", descripcion: "La señal inalámbrica se desconecta constantemente en el segundo piso del edificio.", categoria: "Red", prioridad: "Alta", estado: "En proceso", creador: ana, asignado: diego, diasAtras: 9 },
    { titulo: "Error al guardar formulario", descripcion: "El formulario de registro pierde los datos capturados al intentar guardar los cambios.", categoria: "Software", prioridad: "Crítica", estado: "Pendiente", creador: ana, asignado: null, diasAtras: 8 },
    { titulo: "Equipo se reinicia solo", descripcion: "La computadora se reinicia de forma aleatoria varias veces durante la jornada laboral.", categoria: "Hardware", prioridad: "Alta", estado: "Cancelada", creador: maria, asignado: carlos, diasAtras: 7 },
    { titulo: "Permisos insuficientes", descripcion: "El usuario no puede editar los documentos compartidos del área de recursos humanos.", categoria: "Acceso", prioridad: "Media", estado: "Pendiente", creador: ana, asignado: null, diasAtras: 6 }
  ];

  logger.info("Sembrando incidencias de ejemplo...");
  let seq = 0;
  for (const item of demoIncidents) {
    seq += 1;
    const createdAt = new Date(Date.now() - item.diasAtras * 24 * 60 * 60 * 1000);
    const resuelto = item.estado === "Resuelta";
    const fechaResolucion = resuelto
      ? new Date(createdAt.getTime() + (item.horasResolucion || 8) * 60 * 60 * 1000)
      : null;
    const updatedAt = fechaResolucion || createdAt;

    const historial = [
      {
        accion: "Creación",
        descripcion: `La incidencia fue registrada por ${item.creador.nombre}.`,
        usuario: item.creador,
        fecha: createdAt
      }
    ];
    if (item.asignado) {
      historial.push({
        accion: "Reasignación",
        descripcion: `La incidencia se asignó a ${item.asignado.nombre}.`,
        usuario: admin,
        fecha: new Date(createdAt.getTime() + 60 * 60 * 1000)
      });
    }
    if (item.estado !== "Pendiente") {
      historial.push({
        accion: "Cambio de estado",
        descripcion: `El estado cambió a "${item.estado}".`,
        usuario: item.asignado || admin,
        fecha: updatedAt
      });
    }

    const incident = new Incident({
      folio: `INC-DEMO-${String(seq).padStart(3, "0")}`,
      titulo: item.titulo,
      descripcion: item.descripcion,
      categoria: item.categoria,
      prioridad: item.prioridad,
      estado: item.estado,
      creadoPor: item.creador,
      asignadoA: item.asignado,
      comentarios: item.asignado
        ? [
            {
              autor: item.asignado,
              texto: "Quedo al pendiente de este caso, cualquier novedad la registro aquí.",
              fecha: new Date(createdAt.getTime() + 2 * 60 * 60 * 1000)
            }
          ]
        : [],
      historial,
      fechaResolucion
    });

    incident.set("createdAt", createdAt);
    incident.set("updatedAt", updatedAt);
    await incident.save({ timestamps: false });
  }

  logger.info(`Se sembraron ${demoIncidents.length} incidencias de ejemplo.`);
  await disconnectDatabase();
  process.exit(0);
}

seed().catch((error) => {
  logger.error("Error al sembrar incidencias:", error);
  process.exit(1);
});
