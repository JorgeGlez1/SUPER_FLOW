const { body, param, query } = require("express-validator");
const Incident = require("../models/Incident");

function validateAsignado(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object") throw new Error("El usuario asignado no es válido.");
  if (!value.id || !value.nombre || !value.email) {
    throw new Error("El usuario asignado debe incluir id, nombre y email.");
  }
  return true;
}

const createIncidentValidator = [
  body("titulo")
    .trim()
    .notEmpty().withMessage("El título es obligatorio.")
    .isLength({ min: 5, max: 120 }).withMessage("El título debe tener entre 5 y 120 caracteres."),
  body("descripcion")
    .trim()
    .notEmpty().withMessage("La descripción es obligatoria.")
    .isLength({ min: 20, max: 1000 }).withMessage("La descripción debe tener entre 20 y 1000 caracteres."),
  body("categoria")
    .isIn(Incident.CATEGORIAS)
    .withMessage(`La categoría debe ser una de: ${Incident.CATEGORIAS.join(", ")}.`),
  body("prioridad")
    .optional()
    .isIn(Incident.PRIORIDADES)
    .withMessage(`La prioridad debe ser una de: ${Incident.PRIORIDADES.join(", ")}.`)
];

const updateIncidentValidator = [
  param("id").isMongoId().withMessage("El identificador de la incidencia no es válido."),
  body("titulo")
    .optional()
    .trim()
    .isLength({ min: 5, max: 120 }).withMessage("El título debe tener entre 5 y 120 caracteres."),
  body("descripcion")
    .optional()
    .trim()
    .isLength({ min: 20, max: 1000 }).withMessage("La descripción debe tener entre 20 y 1000 caracteres."),
  body("categoria")
    .optional()
    .isIn(Incident.CATEGORIAS)
    .withMessage(`La categoría debe ser una de: ${Incident.CATEGORIAS.join(", ")}.`),
  body("prioridad")
    .optional()
    .isIn(Incident.PRIORIDADES)
    .withMessage(`La prioridad debe ser una de: ${Incident.PRIORIDADES.join(", ")}.`),
  body("estado")
    .optional()
    .isIn(Incident.ESTADOS)
    .withMessage(`El estado debe ser uno de: ${Incident.ESTADOS.join(", ")}.`),
  body("asignadoA").optional({ nullable: true }).custom(validateAsignado)
];

const incidentIdParamValidator = [
  param("id").isMongoId().withMessage("El identificador de la incidencia no es válido.")
];

const commentValidator = [
  param("id").isMongoId().withMessage("El identificador de la incidencia no es válido."),
  body("texto")
    .trim()
    .notEmpty().withMessage("El comentario no puede estar vacío.")
    .isLength({ min: 1, max: 1000 }).withMessage("El comentario no puede superar los 1000 caracteres.")
];

const listIncidentsValidator = [
  query("page").optional().isInt({ min: 1 }).withMessage("La página debe ser un número entero mayor a 0."),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("El límite debe ser un número entre 1 y 100."),
  query("estado").optional().isIn(Incident.ESTADOS).withMessage("El estado del filtro no es válido."),
  query("prioridad").optional().isIn(Incident.PRIORIDADES).withMessage("La prioridad del filtro no es válida."),
  query("categoria").optional().isIn(Incident.CATEGORIAS).withMessage("La categoría del filtro no es válida."),
  query("sortOrder").optional().isIn(["asc", "desc"]).withMessage("El orden debe ser asc o desc.")
];

const reportQueryValidator = [
  query("estado").optional().isIn(Incident.ESTADOS).withMessage("El estado del filtro no es válido."),
  query("prioridad").optional().isIn(Incident.PRIORIDADES).withMessage("La prioridad del filtro no es válida."),
  query("categoria").optional().isIn(Incident.CATEGORIAS).withMessage("La categoría del filtro no es válida.")
];

module.exports = {
  createIncidentValidator,
  updateIncidentValidator,
  incidentIdParamValidator,
  commentValidator,
  listIncidentsValidator,
  reportQueryValidator
};
