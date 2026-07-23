const { Router } = require("express");
const incidentController = require("../controllers/incident.controller");
const authenticate = require("../middlewares/authenticate");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const {
  createIncidentValidator,
  updateIncidentValidator,
  incidentIdParamValidator,
  commentValidator,
  listIncidentsValidator
} = require("../validators/incident.validator");

const router = Router();

router.use(authenticate);

router.post("/", createIncidentValidator, validate, incidentController.createIncident);
router.get("/", listIncidentsValidator, validate, incidentController.listIncidents);
router.get("/:id", incidentIdParamValidator, validate, incidentController.getIncidentById);
router.put("/:id", updateIncidentValidator, validate, incidentController.updateIncident);
router.delete("/:id", authorize("admin"), incidentIdParamValidator, validate, incidentController.deleteIncident);
router.post("/:id/comentarios", commentValidator, validate, incidentController.addComment);

module.exports = router;
