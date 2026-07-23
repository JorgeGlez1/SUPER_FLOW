const ApiError = require("../utils/ApiError");
const { verifyAccessToken } = require("../utils/jwt");

function authenticate(req, _res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(ApiError.unauthorized("Debes iniciar sesión para acceder a este recurso."));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      nombre: payload.nombre,
      email: payload.email,
      rol: payload.rol
    };
    return next();
  } catch (error) {
    return next(ApiError.unauthorized("La sesión expiró o el token no es válido."));
  }
}

module.exports = authenticate;
