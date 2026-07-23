const asyncHandler = require("../utils/asyncHandler");
const incidentService = require("../services/incident.service");

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);
  res.status(201).json({
    success: true,
    message: "Incidencia registrada correctamente.",
    data: incident
  });
});

const listIncidents = asyncHandler(async (req, res) => {
  const result = await incidentService.listIncidents(req.query, req.user);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id, req.user);
  res.status(200).json({ success: true, data: incident });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
  res.status(200).json({ success: true, message: "Incidencia actualizada correctamente.", data: incident });
});

const deleteIncident = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident(req.params.id);
  res.status(200).json({ success: true, message: "Incidencia eliminada correctamente." });
});

const addComment = asyncHandler(async (req, res) => {
  const incident = await incidentService.addComment(req.params.id, req.body.texto, req.user);
  res.status(201).json({ success: true, message: "Comentario agregado correctamente.", data: incident });
});

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  addComment
};
