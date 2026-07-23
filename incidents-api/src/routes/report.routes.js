const { Router } = require("express");
const reportController = require("../controllers/report.controller");
const authenticate = require("../middlewares/authenticate");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const { reportQueryValidator } = require("../validators/incident.validator");

const router = Router();

router.get(
  "/incidencias/pdf",
  authenticate,
  authorize("admin", "soporte"),
  reportQueryValidator,
  validate,
  reportController.downloadIncidentReport
);

module.exports = router;
