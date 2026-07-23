const bcrypt = require("bcryptjs");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const { signAccessToken } = require("../utils/jwt");
const { toUserDTO } = require("../dtos/user.dto");
const userRepository = require("../repositories/user.repository");

function buildToken(user) {
  return signAccessToken({
    sub: String(user._id || user.id),
    nombre: user.nombre,
    email: user.email,
    rol: user.rol
  });
}

async function register({ nombre, email, password }) {
  const alreadyExists = await userRepository.existsByEmail(email);
  if (alreadyExists) {
    throw ApiError.conflict("Ya existe una cuenta registrada con este correo electrónico.");
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await userRepository.createUser({
    nombre,
    email,
    passwordHash,
    rol: "usuario"
  });

  return { user: toUserDTO(user), token: buildToken(user) };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email, true);
  if (!user) {
    throw ApiError.unauthorized("Correo o contraseña incorrectos.");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized("Correo o contraseña incorrectos.");
  }

  if (user.estado !== "activo") {
    throw ApiError.forbidden("Tu cuenta se encuentra inactiva. Contacta a un administrador.");
  }

  return { user: toUserDTO(user), token: buildToken(user) };
}

module.exports = { register, login };
