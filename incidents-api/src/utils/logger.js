function timestamp() {
  return new Date().toISOString();
}

function info(...args) {
  console.log(`[INFO] ${timestamp()} [incidents-api]`, ...args);
}

function warn(...args) {
  console.warn(`[WARN] ${timestamp()} [incidents-api]`, ...args);
}

function error(...args) {
  console.error(`[ERROR] ${timestamp()} [incidents-api]`, ...args);
}

function debug(...args) {
  if (process.env.NODE_ENV !== "production") {
    console.debug(`[DEBUG] ${timestamp()} [incidents-api]`, ...args);
  }
}

module.exports = { info, warn, error, debug };
