const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/auth.service");

const register = asyncHandler(async (req, res) => {
  const { nombre, email, password } = req.body;
  const result = await authService.register({ nombre, email, password });
  res.status(201).json({
    success: true,
    message: "Cuenta creada correctamente.",
    data: result
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  res.status(200).json({
    success: true,
    message: "Inicio de sesión exitoso.",
    data: result
  });
});

module.exports = { register, login };
