const { body } = require("express-validator");

const registerValidator = [
  body("nombre")
    .trim()
    .notEmpty().withMessage("El nombre es obligatorio.")
    .isLength({ min: 3, max: 80 }).withMessage("El nombre debe tener entre 3 y 80 caracteres."),
  body("email")
    .trim()
    .notEmpty().withMessage("El correo electrónico es obligatorio.")
    .isEmail().withMessage("El correo electrónico no tiene un formato válido.")
    .normalizeEmail(),
  body("password")
    .notEmpty().withMessage("La contraseña es obligatoria.")
    .isLength({ min: 8 }).withMessage("La contraseña debe tener al menos 8 caracteres.")
    .matches(/[A-Z]/).withMessage("La contraseña debe incluir al menos una letra mayúscula.")
    .matches(/[a-z]/).withMessage("La contraseña debe incluir al menos una letra minúscula.")
    .matches(/[0-9]/).withMessage("La contraseña debe incluir al menos un número.")
];

const loginValidator = [
  body("email")
    .trim()
    .notEmpty().withMessage("El correo electrónico es obligatorio.")
    .isEmail().withMessage("El correo electrónico no tiene un formato válido.")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("La contraseña es obligatoria.")
];

module.exports = { registerValidator, loginValidator };
