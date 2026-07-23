const ApiError = require("../utils/ApiError");

function authorize(...allowedRoles) {
  return function authorizeMiddleware(req, _res, next) {
    if (!req.user) {
      return next(ApiError.unauthorized("Debes iniciar sesión para acceder a este recurso."));
    }
    if (!allowedRoles.includes(req.user.rol)) {
      return next(ApiError.forbidden("No tienes permisos suficientes para realizar esta acción."));
    }
    return next();
  };
}

module.exports = authorize;
