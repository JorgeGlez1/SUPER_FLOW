class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = "Solicitud inválida.", details = null) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = "No autenticado.", details = null) {
    return new ApiError(401, message, details);
  }

  static forbidden(message = "No tienes permisos para realizar esta acción.", details = null) {
    return new ApiError(403, message, details);
  }

  static notFound(message = "Recurso no encontrado.", details = null) {
    return new ApiError(404, message, details);
  }

  static conflict(message = "El recurso ya existe o entra en conflicto.", details = null) {
    return new ApiError(409, message, details);
  }

  static unprocessable(message = "Los datos enviados no son válidos.", details = null) {
    return new ApiError(422, message, details);
  }

  static tooManyRequests(message = "Demasiadas solicitudes, inténtalo más tarde.", details = null) {
    return new ApiError(429, message, details);
  }

  static internal(message = "Error interno del servidor.", details = null) {
    return new ApiError(500, message, details);
  }
}

module.exports = ApiError;
