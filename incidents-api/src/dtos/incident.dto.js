function toIncidentDTO(incidentDocument) {
  if (!incidentDocument) return null;
  const plain =
    typeof incidentDocument.toJSON === "function" ? incidentDocument.toJSON() : incidentDocument;

  return {
    id: String(plain.id || plain._id),
    folio: plain.folio,
    titulo: plain.titulo,
    descripcion: plain.descripcion,
    categoria: plain.categoria,
    prioridad: plain.prioridad,
    estado: plain.estado,
    creadoPor: plain.creadoPor,
    asignadoA: plain.asignadoA,
    comentarios: (plain.comentarios || []).map((comentario) => ({
      id: String(comentario._id || comentario.id),
      autor: comentario.autor,
      texto: comentario.texto,
      fecha: comentario.fecha
    })),
    historial: (plain.historial || []).map((entrada) => ({
      id: String(entrada._id || entrada.id),
      accion: entrada.accion,
      descripcion: entrada.descripcion,
      usuario: entrada.usuario,
      fecha: entrada.fecha
    })),
    fechaResolucion: plain.fechaResolucion,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt
  };
}

function toIncidentListDTO(incidentDocuments) {
  return incidentDocuments.map(toIncidentDTO);
}

module.exports = { toIncidentDTO, toIncidentListDTO };
