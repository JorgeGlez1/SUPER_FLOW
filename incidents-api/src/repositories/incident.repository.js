const Incident = require("../models/Incident");
const Counter = require("../models/Counter");

async function getNextFolio() {
  const year = new Date().getFullYear();
  const counterId = `incidencia_${year}`;
  const counter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return `INC-${year}-${String(counter.seq).padStart(3, "0")}`;
}

async function createIncident(data) {
  return Incident.create(data);
}

async function findById(id) {
  return Incident.findById(id);
}

async function findAll({ filter = {}, skip = 0, limit = 10, sort = { createdAt: -1 } } = {}) {
  return Incident.find(filter).sort(sort).skip(skip).limit(limit);
}

async function countAll(filter = {}) {
  return Incident.countDocuments(filter);
}

async function updateById(id, data) {
  return Incident.findByIdAndUpdate(id, data, { new: true, runValidators: true });
}

async function deleteById(id) {
  return Incident.findByIdAndDelete(id);
}

async function pushComment(id, comentario) {
  return Incident.findByIdAndUpdate(
    id,
    { $push: { comentarios: comentario } },
    { new: true, runValidators: true }
  );
}

async function pushHistory(id, entry) {
  return Incident.findByIdAndUpdate(id, { $push: { historial: entry } }, { new: true });
}

async function aggregate(pipeline) {
  return Incident.aggregate(pipeline);
}

module.exports = {
  getNextFolio,
  createIncident,
  findById,
  findAll,
  countAll,
  updateById,
  deleteById,
  pushComment,
  pushHistory,
  aggregate
};
