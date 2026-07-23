const mongoose = require("mongoose");

const EMAIL_REGEX = /^[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}$/;

const userSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio."],
      trim: true,
      minlength: [3, "El nombre debe tener al menos 3 caracteres."],
      maxlength: [80, "El nombre no puede superar los 80 caracteres."]
    },
    email: {
      type: String,
      required: [true, "El correo electrónico es obligatorio."],
      trim: true,
      lowercase: true,
      unique: true,
      match: [EMAIL_REGEX, "El correo electrónico no tiene un formato válido."]
    },
    passwordHash: {
      type: String,
      required: [true, "La contraseña es obligatoria."],
      select: false
    },
    rol: {
      type: String,
      enum: {
        values: ["admin", "soporte", "usuario"],
        message: "El rol '{VALUE}' no es válido. Usa admin, soporte o usuario."
      },
      default: "usuario"
    },
    estado: {
      type: String,
      enum: {
        values: ["activo", "inactivo"],
        message: "El estado '{VALUE}' no es válido."
      },
      default: "activo"
    },
    departamento: {
      type: String,
      trim: true,
      default: "Sin asignar",
      maxlength: [60, "El departamento no puede superar los 60 caracteres."]
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      }
    }
  }
);

userSchema.index({ rol: 1 });

module.exports = mongoose.model("User", userSchema);
