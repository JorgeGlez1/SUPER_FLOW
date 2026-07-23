const jwt = require("jsonwebtoken");
const env = require("../config/env");

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: "supportflow-auth-api"
  });
}

module.exports = { verifyAccessToken };
