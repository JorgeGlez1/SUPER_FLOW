const { body, param, query } = require("express-validator");

const updateProfileValidator = [
  body("nombre")
    .optional()
    .trim()
    .isLength({ min: 3, max: 80 }).withMessage("El nombre debe tener entre 3 y 80 caracteres."),
  body("email")
    .optional()
    .trim()
    .isEmail().withMessage("El correo electrónico no tiene un formato válido.")
    .normalizeEmail()
];

const userIdParamValidator = [
  param("id").isMongoId().withMessage("El identificador de usuario no es válido.")
];

const updateUserValidator = [
  param("id").isMongoId().withMessage("El identificador de usuario no es válido."),
  body("nombre")
    .optional()
    .trim()
    .isLength({ min: 3, max: 80 }).withMessage("El nombre debe tener entre 3 y 80 caracteres."),
  body("email")
    .optional()
    .trim()
    .isEmail().withMessage("El correo electrónico no tiene un formato válido.")
    .normalizeEmail(),
  body("rol")
    .optional()
    .isIn(["admin", "soporte", "usuario"]).withMessage("El rol debe ser admin, soporte o usuario."),
  body("estado")
    .optional()
    .isIn(["activo", "inactivo"]).withMessage("El estado debe ser activo o inactivo."),
  body("departamento")
    .optional()
    .trim()
    .isLength({ max: 60 }).withMessage("El departamento no puede superar los 60 caracteres.")
];

const listUsersValidator = [
  query("page").optional().isInt({ min: 1 }).withMessage("La página debe ser un número entero mayor a 0."),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("El límite debe ser un número entre 1 y 100.")
];

module.exports = {
  updateProfileValidator,
  userIdParamValidator,
  updateUserValidator,
  listUsersValidator
};
