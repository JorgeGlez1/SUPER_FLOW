const ApiError = require("../utils/ApiError");
const { toUserDTO, toUserListDTO } = require("../dtos/user.dto");
const userRepository = require("../repositories/user.repository");

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw ApiError.notFound("El usuario no existe.");
  return toUserDTO(user);
}

async function updateProfile(userId, { nombre, email }) {
  if (email) {
    const existing = await userRepository.findByEmail(email);
    if (existing && String(existing._id) !== String(userId)) {
      throw ApiError.conflict("El correo electrónico ya está en uso por otra cuenta.");
    }
  }
  const user = await userRepository.updateById(userId, { nombre, email });
  if (!user) throw ApiError.notFound("El usuario no existe.");
  return toUserDTO(user);
}

async function listUsers({ page = 1, limit = 10, search = "", rol = "", estado = "" } = {}) {
  const filter = {};
  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ nombre: regex }, { email: regex }];
  }
  if (rol) filter.rol = rol;
  if (estado) filter.estado = estado;

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    userRepository.findAll({ filter, skip, limit, sort: { createdAt: -1 } }),
    userRepository.countAll(filter)
  ]);

  return {
    data: toUserListDTO(users),
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  };
}

async function getUserById(id) {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound("El usuario no existe.");
  return toUserDTO(user);
}

async function updateUser(id, { nombre, email, rol, estado, departamento }) {
  if (email) {
    const existing = await userRepository.findByEmail(email);
    if (existing && String(existing._id) !== String(id)) {
      throw ApiError.conflict("El correo electrónico ya está en uso por otra cuenta.");
    }
  }
  const user = await userRepository.updateById(id, { nombre, email, rol, estado, departamento });
  if (!user) throw ApiError.notFound("El usuario no existe.");
  return toUserDTO(user);
}

async function deleteUser(id, requesterId) {
  if (String(id) === String(requesterId)) {
    throw ApiError.badRequest("No puedes eliminar tu propia cuenta mientras tienes la sesión iniciada.");
  }
  const user = await userRepository.deleteById(id);
  if (!user) throw ApiError.notFound("El usuario no existe.");
  return toUserDTO(user);
}

module.exports = { getProfile, updateProfile, listUsers, getUserById, updateUser, deleteUser };
