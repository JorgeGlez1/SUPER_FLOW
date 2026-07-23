const { validationResult } = require("express-validator");
const ApiError = require("../utils/ApiError");

function validate(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({ field: err.path, message: err.msg }));
    return next(ApiError.unprocessable("Los datos enviados no son válidos.", details));
  }
  return next();
}

module.exports = validate;
