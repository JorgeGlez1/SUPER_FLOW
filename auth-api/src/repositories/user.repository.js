const User = require("../models/User");

async function createUser(data) {
  return User.create(data);
}

async function findByEmail(email, includePassword = false) {
  const query = User.findOne({ email: email.toLowerCase().trim() });
  if (includePassword) query.select("+passwordHash");
  return query.exec();
}

async function findById(id, includePassword = false) {
  const query = User.findById(id);
  if (includePassword) query.select("+passwordHash");
  return query.exec();
}

async function findAll({ filter = {}, skip = 0, limit = 10, sort = { createdAt: -1 } } = {}) {
  return User.find(filter).sort(sort).skip(skip).limit(limit).exec();
}

async function countAll(filter = {}) {
  return User.countDocuments(filter);
}

async function updateById(id, data) {
  return User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
}

async function deleteById(id) {
  return User.findByIdAndDelete(id);
}

async function existsByEmail(email) {
  const count = await User.countDocuments({ email: email.toLowerCase().trim() });
  return count > 0;
}

module.exports = {
  createUser,
  findByEmail,
  findById,
  findAll,
  countAll,
  updateById,
  deleteById,
  existsByEmail
};
