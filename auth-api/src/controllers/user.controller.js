const asyncHandler = require("../utils/asyncHandler");
const userService = require("../services/user.service");

const getMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  res.status(200).json({ success: true, data: user });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  res.status(200).json({ success: true, message: "Perfil actualizado correctamente.", data: user });
});

const listUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search = "", rol = "", estado = "" } = req.query;
  const result = await userService.listUsers({
    page: Number(page),
    limit: Number(limit),
    search,
    rol,
    estado
  });
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.status(200).json({ success: true, data: user });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  res.status(200).json({ success: true, message: "Usuario actualizado correctamente.", data: user });
});

const deleteUser = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.params.id, req.user.id);
  res.status(200).json({ success: true, message: "Usuario eliminado correctamente." });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  listUsers,
  getUserById,
  updateUser,
  deleteUser
};
