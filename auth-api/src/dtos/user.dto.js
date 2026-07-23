function toUserDTO(userDocument) {
  if (!userDocument) return null;
  const plain = typeof userDocument.toJSON === "function" ? userDocument.toJSON() : userDocument;

  return {
    id: String(plain.id || plain._id),
    nombre: plain.nombre,
    email: plain.email,
    rol: plain.rol,
    estado: plain.estado,
    departamento: plain.departamento,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt
  };
}

function toUserListDTO(userDocuments) {
  return userDocuments.map(toUserDTO);
}

module.exports = { toUserDTO, toUserListDTO };
