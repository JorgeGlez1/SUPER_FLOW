const jwt = require("jsonwebtoken");
const env = require("../config/env");

function signAccessToken(payload) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: "supportflow-auth-api"
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: "supportflow-auth-api"
  });
}

module.exports = { signAccessToken, verifyAccessToken };
