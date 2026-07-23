const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

function errorHandler(err, req, res, _next) {
  let apiError = err;

  if (!(err instanceof ApiError)) {
    if (err.name === "ValidationError" && err.errors) {
      const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
      apiError = ApiError.unprocessable("Los datos enviados no son válidos.", details);
    } else if (err.name === "CastError") {
      apiError = ApiError.badRequest(`El valor "${err.value}" no es válido para el campo "${err.path}".`);
    } else if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || "campo";
      apiError = ApiError.conflict(`Ya existe un registro con ese valor en "${field}".`);
    } else {
      apiError = ApiError.internal(
        process.env.NODE_ENV === "production" ? "Error interno del servidor." : err.message
      );
    }
  }

  if (apiError.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} ->`, err);
  }

  res.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    details: apiError.details || undefined
  });
}

module.exports = errorHandler;
