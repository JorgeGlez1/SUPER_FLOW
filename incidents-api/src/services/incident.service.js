const ApiError = require("../utils/ApiError");
const { toIncidentDTO, toIncidentListDTO } = require("../dtos/incident.dto");
const incidentRepository = require("../repositories/incident.repository");

const EDITABLE_BY_OWNER = ["titulo", "descripcion", "categoria", "prioridad"];
const EDITABLE_BY_SUPPORT = ["estado", "prioridad", "asignadoA"];
const EDITABLE_BY_ADMIN = ["titulo", "descripcion", "categoria", "prioridad", "estado", "asignadoA"];
const ALLOWED_SORT_FIELDS = ["createdAt", "updatedAt", "titulo", "prioridad", "estado", "folio"];

function toParticipant(user) {
  return { id: String(user.id), nombre: user.nombre, email: user.email };
}

function canView(incident, currentUser) {
  if (currentUser.rol === "admin" || currentUser.rol === "soporte") return true;
  return incident.creadoPor.id === String(currentUser.id);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function createIncident(data, currentUser) {
  const folio = await incidentRepository.getNextFolio();
  const creador = toParticipant(currentUser);

  const incident = await incidentRepository.createIncident({
    folio,
    titulo: data.titulo,
    descripcion: data.descripcion,
    categoria: data.categoria,
    prioridad: data.prioridad || "Media",
    estado: "Pendiente",
    creadoPor: creador,
    asignadoA: null,
    historial: [
      {
        accion: "Creación",
        descripcion: `La incidencia ${folio} fue registrada.`,
        usuario: creador,
        fecha: new Date()
      }
    ]
  });

  return toIncidentDTO(incident);
}

async function listIncidents(query, currentUser) {
  const {
    page = 1,
    limit = 10,
    search = "",
    estado = "",
    prioridad = "",
    categoria = "",
    asignadoA = "",
    sortBy = "createdAt",
    sortOrder = "desc"
  } = query;

  const filter = {};
  if (currentUser.rol === "usuario") {
    filter["creadoPor.id"] = String(currentUser.id);
  }
  if (estado) filter.estado = estado;
  if (prioridad) filter.prioridad = prioridad;
  if (categoria) filter.categoria = categoria;
  if (asignadoA) filter["asignadoA.id"] = asignadoA;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ folio: regex }, { titulo: regex }, { descripcion: regex }];
  }

  const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : "createdAt";
  const sort = { [sortField]: sortOrder === "asc" ? 1 : -1 };

  const pageNumber = Number(page) || 1;
  const limitNumber = Number(limit) || 10;
  const skip = (pageNumber - 1) * limitNumber;

  const [incidents, total] = await Promise.all([
    incidentRepository.findAll({ filter, skip, limit: limitNumber, sort }),
    incidentRepository.countAll(filter)
  ]);

  return {
    data: toIncidentListDTO(incidents),
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.max(1, Math.ceil(total / limitNumber))
    }
  };
}

async function getIncidentById(id, currentUser) {
  const incident = await incidentRepository.findById(id);
  if (!incident) throw ApiError.notFound("La incidencia no existe.");
  if (!canView(incident, currentUser)) {
    throw ApiError.forbidden("No tienes permisos para consultar esta incidencia.");
  }
  return toIncidentDTO(incident);
}

async function updateIncident(id, changes, currentUser) {
  const incident = await incidentRepository.findById(id);
  if (!incident) throw ApiError.notFound("La incidencia no existe.");

  const isOwner = incident.creadoPor.id === String(currentUser.id);
  let allowedFields;

  if (currentUser.rol === "admin") {
    allowedFields = EDITABLE_BY_ADMIN;
  } else if (currentUser.rol === "soporte") {
    allowedFields = EDITABLE_BY_SUPPORT;
  } else if (isOwner && incident.estado === "Pendiente") {
    allowedFields = EDITABLE_BY_OWNER;
  } else {
    throw ApiError.forbidden("No tienes permisos para modificar esta incidencia.");
  }

  const actor = toParticipant(currentUser);
  const setFields = {};
  const historyEntries = [];

  for (const field of Object.keys(changes)) {
    if (!allowedFields.includes(field)) continue;
    const newValue = changes[field];

    if (field === "estado" && newValue !== incident.estado) {
      historyEntries.push({
        accion: "Cambio de estado",
        descripcion: `El estado cambió de "${incident.estado}" a "${newValue}".`,
        usuario: actor,
        fecha: new Date()
      });
      setFields.estado = newValue;
      setFields.fechaResolucion = newValue === "Resuelta" ? new Date() : null;
    } else if (field === "prioridad" && newValue !== incident.prioridad) {
      historyEntries.push({
        accion: "Cambio de prioridad",
        descripcion: `La prioridad cambió de "${incident.prioridad}" a "${newValue}".`,
        usuario: actor,
        fecha: new Date()
      });
      setFields.prioridad = newValue;
    } else if (field === "asignadoA") {
      const previous = incident.asignadoA ? incident.asignadoA.nombre : "Sin asignar";
      const next = newValue ? newValue.nombre : "Sin asignar";
      if (previous !== next) {
        historyEntries.push({
          accion: "Reasignación",
          descripcion: `La incidencia se reasignó de "${previous}" a "${next}".`,
          usuario: actor,
          fecha: new Date()
        });
      }
      setFields.asignadoA = newValue || null;
    } else {
      setFields[field] = newValue;
    }
  }

  if (Object.keys(setFields).length === 0 && historyEntries.length === 0) {
    return toIncidentDTO(incident);
  }

  const updatePayload = {};
  if (Object.keys(setFields).length > 0) updatePayload.$set = setFields;
  if (historyEntries.length > 0) updatePayload.$push = { historial: { $each: historyEntries } };

  const updated = await incidentRepository.updateById(id, updatePayload);
  return toIncidentDTO(updated);
}

async function deleteIncident(id) {
  const incident = await incidentRepository.deleteById(id);
  if (!incident) throw ApiError.notFound("La incidencia no existe.");
  return toIncidentDTO(incident);
}

async function addComment(id, texto, currentUser) {
  const incident = await incidentRepository.findById(id);
  if (!incident) throw ApiError.notFound("La incidencia no existe.");
  if (!canView(incident, currentUser)) {
    throw ApiError.forbidden("No tienes permisos para comentar esta incidencia.");
  }

  const autor = toParticipant(currentUser);
  const updated = await incidentRepository.pushComment(id, { autor, texto, fecha: new Date() });
  return toIncidentDTO(updated);
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  addComment
};
