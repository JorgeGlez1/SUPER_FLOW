const { Router } = require("express");
const userController = require("../controllers/user.controller");
const authenticate = require("../middlewares/authenticate");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
const {
  updateProfileValidator,
  userIdParamValidator,
  updateUserValidator,
  listUsersValidator
} = require("../validators/user.validator");

const router = Router();

router.use(authenticate);

router.get("/perfil", userController.getMyProfile);
router.put("/perfil", updateProfileValidator, validate, userController.updateMyProfile);

router.get("/", authorize("admin", "soporte"), listUsersValidator, validate, userController.listUsers);
router.get("/:id", authorize("admin", "soporte"), userIdParamValidator, validate, userController.getUserById);
router.put("/:id", authorize("admin"), updateUserValidator, validate, userController.updateUser);
router.delete("/:id", authorize("admin"), userIdParamValidator, validate, userController.deleteUser);

module.exports = router;
