const env = require("../config/env");

const state = {
  startedAt: Date.now(),
  requests: [],
  totalRequests: 0,
  errorCount: 0
};

function recordRequest({ method, path, statusCode, latencyMs, user }) {
  state.totalRequests += 1;
  if (statusCode >= 500) state.errorCount += 1;

  state.requests.push({
    time: new Date().toISOString(),
    service: "API Incidencias",
    method,
    endpoint: path,
    status: statusCode,
    latency: Math.round(latencyMs),
    user: user || "anónimo"
  });

  if (state.requests.length > env.metricsBufferSize) {
    state.requests.shift();
  }
}

function getSummary() {
  const requests = state.requests;
  const total = state.totalRequests;
  const avgLatency = requests.length
    ? Math.round(requests.reduce((sum, r) => sum + r.latency, 0) / requests.length)
    : 0;

  const statusBuckets = { "2xx": 0, "4xx": 0, "5xx": 0 };
  const endpointCounts = {};
  requests.forEach((r) => {
    const bucket = `${String(r.status)[0]}xx`;
    if (statusBuckets[bucket] !== undefined) statusBuckets[bucket] += 1;
    endpointCounts[r.endpoint] = (endpointCounts[r.endpoint] || 0) + 1;
  });

  const errorRate = total ? Number(((state.errorCount / total) * 100).toFixed(2)) : 0;
  const uptimeSeconds = Math.round((Date.now() - state.startedAt) / 1000);

  return {
    service: "API Incidencias",
    totalRequests: total,
    averageLatencyMs: avgLatency,
    errorRatePercent: errorRate,
    uptimePercent: Number((100 - errorRate).toFixed(2)),
    uptimeSeconds,
    statusBuckets,
    endpointCounts,
    recentLogs: requests.slice(-20).reverse(),
    latencySeries: requests.slice(-15).map((r) => ({ time: r.time, latency: r.latency }))
  };
}

module.exports = { recordRequest, getSummary };
