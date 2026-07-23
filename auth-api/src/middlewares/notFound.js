const ApiError = require("../utils/ApiError");

function notFound(req, _res, next) {
  next(ApiError.notFound(`La ruta ${req.method} ${req.originalUrl} no existe en esta API.`));
}

module.exports = notFound;
