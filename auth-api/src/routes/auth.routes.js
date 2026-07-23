const { Router } = require("express");
const authController = require("../controllers/auth.controller");
const { registerValidator, loginValidator } = require("../validators/auth.validator");
const validate = require("../middlewares/validate");
const { loginLimiter } = require("../middlewares/rateLimiters");

const router = Router();

router.post("/registro", registerValidator, validate, authController.register);
router.post("/login", loginLimiter, loginValidator, validate, authController.login);

module.exports = router;
