const mongoose = require("mongoose");

const CATEGORIAS = ["Hardware", "Software", "Red", "Acceso", "Otro"];
const PRIORIDADES = ["Baja", "Media", "Alta", "Crítica"];
const ESTADOS = ["Pendiente", "En proceso", "Resuelta", "Cancelada"];

const participanteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true }
  },
  { _id: false }
);

const comentarioSchema = new mongoose.Schema(
  {
    autor: { type: participanteSchema, required: true },
    texto: {
      type: String,
      required: [true, "El comentario no puede estar vacío."],
      trim: true,
      minlength: [1, "El comentario no puede estar vacío."],
      maxlength: [1000, "El comentario no puede superar los 1000 caracteres."]
    },
    fecha: { type: Date, default: Date.now }
  },
  { _id: true }
);

const historialSchema = new mongoose.Schema(
  {
    accion: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true, trim: true },
    usuario: { type: participanteSchema, required: true },
    fecha: { type: Date, default: Date.now }
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    folio: {
      type: String,
      required: true,
      unique: true
    },
    titulo: {
      type: String,
      required: [true, "El título es obligatorio."],
      trim: true,
      minlength: [5, "El título debe tener al menos 5 caracteres."],
      maxlength: [120, "El título no puede superar los 120 caracteres."]
    },
    descripcion: {
      type: String,
      required: [true, "La descripción es obligatoria."],
      trim: true,
      minlength: [20, "La descripción debe tener al menos 20 caracteres."],
      maxlength: [1000, "La descripción no puede superar los 1000 caracteres."]
    },
    categoria: {
      type: String,
      enum: { values: CATEGORIAS, message: "La categoría '{VALUE}' no es válida." },
      required: true
    },
    prioridad: {
      type: String,
      enum: { values: PRIORIDADES, message: "La prioridad '{VALUE}' no es válida." },
      required: true,
      default: "Media"
    },
    estado: {
      type: String,
      enum: { values: ESTADOS, message: "El estado '{VALUE}' no es válido." },
      required: true,
      default: "Pendiente"
    },
    creadoPor: { type: participanteSchema, required: true },
    asignadoA: { type: participanteSchema, default: null },
    comentarios: { type: [comentarioSchema], default: [] },
    historial: { type: [historialSchema], default: [] },
    fechaResolucion: { type: Date, default: null }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      }
    }
  }
);

incidentSchema.index({ titulo: "text", descripcion: "text", folio: "text" });
incidentSchema.index({ estado: 1 });
incidentSchema.index({ prioridad: 1 });
incidentSchema.index({ categoria: 1 });
incidentSchema.index({ "creadoPor.id": 1 });
incidentSchema.index({ "asignadoA.id": 1 });
incidentSchema.index({ createdAt: -1 });

incidentSchema.statics.CATEGORIAS = CATEGORIAS;
incidentSchema.statics.PRIORIDADES = PRIORIDADES;
incidentSchema.statics.ESTADOS = ESTADOS;

module.exports = mongoose.model("Incident", incidentSchema);
