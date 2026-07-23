function timestamp() {
  return new Date().toISOString();
}

function info(...args) {
  console.log(`[INFO] ${timestamp()} [auth-api]`, ...args);
}

function warn(...args) {
  console.warn(`[WARN] ${timestamp()} [auth-api]`, ...args);
}

function error(...args) {
  console.error(`[ERROR] ${timestamp()} [auth-api]`, ...args);
}

function debug(...args) {
  if (process.env.NODE_ENV !== "production") {
    console.debug(`[DEBUG] ${timestamp()} [auth-api]`, ...args);
  }
}

module.exports = { info, warn, error, debug };
