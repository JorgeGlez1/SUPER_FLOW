const incidentRepository = require("../repositories/incident.repository");

const ESTADOS = ["Pendiente", "En proceso", "Resuelta", "Cancelada"];
const PRIORIDADES = ["Baja", "Media", "Alta", "Crítica"];
const CATEGORIAS = ["Hardware", "Software", "Red", "Acceso", "Otro"];

function fillCounts(labels, results) {
  const map = new Map(results.map((item) => [item._id, item.count]));
  return labels.map((label) => map.get(label) || 0);
}

function findCount(results, id) {
  const match = results.find((item) => item._id === id);
  return match ? match.count : 0;
}

async function getSummary() {
  const [
    total,
    porEstado,
    porPrioridad,
    porCategoria,
    porUsuarioAsignado,
    porUsuarioCreador,
    porMesRegistradas,
    porMesResueltas,
    resolucionPorCategoria,
    porDiaRegistradas,
    porDiaResueltas
  ] = await Promise.all([
    incidentRepository.countAll(),
    incidentRepository.aggregate([{ $group: { _id: "$estado", count: { $sum: 1 } } }]),
    incidentRepository.aggregate([{ $group: { _id: "$prioridad", count: { $sum: 1 } } }]),
    incidentRepository.aggregate([{ $group: { _id: "$categoria", count: { $sum: 1 } } }]),
    incidentRepository.aggregate([
      { $group: { _id: { $ifNull: ["$asignadoA.nombre", "Sin asignar"] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]),
    incidentRepository.aggregate([
      { $group: { _id: "$creadoPor.nombre", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]),
    incidentRepository.aggregate([
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 12 }
    ]),
    incidentRepository.aggregate([
      { $match: { estado: "Resuelta", fechaResolucion: { $ne: null } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$fechaResolucion" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 12 }
    ]),
    incidentRepository.aggregate([
      { $match: { estado: "Resuelta", fechaResolucion: { $ne: null } } },
      {
        $project: {
          categoria: 1,
          horas: { $divide: [{ $subtract: ["$fechaResolucion", "$createdAt"] }, 1000 * 60 * 60] }
        }
      },
      { $group: { _id: "$categoria", promedioHoras: { $avg: "$horas" } } }
    ]),
    incidentRepository.aggregate([
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]),
    incidentRepository.aggregate([
      { $match: { estado: "Resuelta", fechaResolucion: { $ne: null } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$fechaResolucion" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ])
  ]);

  const mesLabels = Array.from(
    new Set([...porMesRegistradas.map((item) => item._id), ...porMesResueltas.map((item) => item._id)])
  ).sort();

  const diaLabels = Array.from(
    new Set([...porDiaRegistradas.map((item) => item._id), ...porDiaResueltas.map((item) => item._id)])
  ).sort();

  const avgResolutionOverall = resolucionPorCategoria.length
    ? resolucionPorCategoria.reduce((sum, item) => sum + item.promedioHoras, 0) / resolucionPorCategoria.length
    : 0;

  return {
    totales: {
      total,
      pendientes: findCount(porEstado, "Pendiente"),
      enProceso: findCount(porEstado, "En proceso"),
      resueltas: findCount(porEstado, "Resuelta"),
      canceladas: findCount(porEstado, "Cancelada"),
      criticas: findCount(porPrioridad, "Crítica"),
      resolucionPromedioHoras: Number(avgResolutionOverall.toFixed(1))
    },
    porEstado: { labels: ESTADOS, data: fillCounts(ESTADOS, porEstado) },
    porPrioridad: { labels: PRIORIDADES, data: fillCounts(PRIORIDADES, porPrioridad) },
    porCategoria: { labels: CATEGORIAS, data: fillCounts(CATEGORIAS, porCategoria) },
    porUsuarioAsignado: {
      labels: porUsuarioAsignado.map((item) => item._id),
      data: porUsuarioAsignado.map((item) => item.count)
    },
    porUsuario: {
      labels: porUsuarioCreador.map((item) => item._id),
      data: porUsuarioCreador.map((item) => item.count)
    },
    porMes: {
      labels: mesLabels,
      registradas: fillCounts(mesLabels, porMesRegistradas),
      resueltas: fillCounts(mesLabels, porMesResueltas)
    },
    porDia: {
      labels: diaLabels,
      registradas: fillCounts(diaLabels, porDiaRegistradas),
      resueltas: fillCounts(diaLabels, porDiaResueltas)
    },
    resolucionPorCategoria: {
      labels: resolucionPorCategoria.map((item) => item._id),
      data: resolucionPorCategoria.map((item) => Number(item.promedioHoras.toFixed(1)))
    }
  };
}

module.exports = { getSummary };
