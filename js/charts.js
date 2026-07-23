const SupportFlowCharts = (() => {
  const charts = {};
  const palette = ["#3457d5", "#16a085", "#f0a202", "#e14d64", "#7c5ce5", "#2f9cc0"];
  const grid = () => getComputedStyle(document.documentElement).getPropertyValue("--border").trim() || "#e5eaf1";
  const text = () => getComputedStyle(document.documentElement).getPropertyValue("--muted").trim() || "#718096";

  function destroy(id) {
    if (charts[id]) {
      charts[id].destroy();
      delete charts[id];
    }
  }

  function make(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroy(id);
    config.options = config.options || {};
    config.options.responsive = true;
    config.options.maintainAspectRatio = false;
    config.options.plugins = config.options.plugins || {};
    config.options.plugins.legend = {
      labels: { color: text(), usePointStyle: true, boxWidth: 8 },
      ...(config.options.plugins.legend || {})
    };
    if (config.options.scales) {
      Object.values(config.options.scales).forEach((axis) => {
        axis.ticks = { color: text(), ...(axis.ticks || {}) };
        axis.grid = { color: grid(), ...(axis.grid || {}) };
        axis.border = { color: grid(), ...(axis.border || {}) };
      });
    }
    charts[id] = new Chart(canvas, config);
  }

  function safe(summary, path, fallback) {
    return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), summary) ?? fallback;
  }

  function renderDashboard(summary, perf) {
    if (!summary) return;

    make("trendChart", {
      type: "line",
      data: {
        labels: summary.porMes.labels,
        datasets: [
          { label: "Registradas", data: summary.porMes.registradas, borderColor: palette[0], backgroundColor: "rgba(52,87,213,.12)", fill: true, tension: 0.35, pointRadius: 3 },
          { label: "Resueltas", data: summary.porMes.resueltas, borderColor: palette[1], backgroundColor: "transparent", tension: 0.35, pointRadius: 3 }
        ]
      },
      options: { scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });

    make("statusChart", {
      type: "doughnut",
      data: {
        labels: summary.porEstado.labels,
        datasets: [{ data: summary.porEstado.data, backgroundColor: [palette[2], palette[0], palette[1], palette[3]], borderWidth: 0 }]
      },
      options: { cutout: "68%", plugins: { legend: { position: "bottom" } } }
    });

    make("categoryChart", {
      type: "bar",
      data: {
        labels: summary.porCategoria.labels,
        datasets: [{ label: "Incidencias", data: summary.porCategoria.data, backgroundColor: palette[0], borderRadius: 7 }]
      },
      options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });

    make("priorityChart", {
      type: "polarArea",
      data: {
        labels: summary.porPrioridad.labels,
        datasets: [{ data: summary.porPrioridad.data, backgroundColor: ["rgba(22,160,133,.75)", "rgba(47,156,192,.75)", "rgba(240,162,2,.75)", "rgba(225,77,100,.75)"], borderWidth: 0 }]
      },
      options: { plugins: { legend: { position: "bottom" } }, scales: { r: { ticks: { display: false }, grid: { color: grid() } } } }
    });

    make("resolutionChart", {
      type: "bar",
      data: {
        labels: summary.resolucionPorCategoria.labels,
        datasets: [{ label: "Horas", data: summary.resolucionPorCategoria.data, backgroundColor: palette, borderRadius: 7 }]
      },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true }, y: { grid: { display: false } } } }
    });

    make("monthlyChart", {
      type: "line",
      data: {
        labels: summary.porMes.labels,
        datasets: [
          { label: "Registradas", data: summary.porMes.registradas, borderColor: palette[0], backgroundColor: "rgba(52,87,213,.12)", fill: true, tension: 0.35 },
          { label: "Resueltas", data: summary.porMes.resueltas, borderColor: palette[1], tension: 0.35 }
        ]
      },
      options: { scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });

    make("agentChart", {
      type: "bar",
      data: {
        labels: summary.porUsuarioAsignado.labels,
        datasets: [{ label: "Incidencias asignadas", data: summary.porUsuarioAsignado.data, backgroundColor: palette[0], borderRadius: 5 }]
      },
      options: { scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });

    make("satisfactionChart", {
      type: "bar",
      data: {
        labels: summary.porUsuario.labels,
        datasets: [{ label: "Incidencias registradas", data: summary.porUsuario.data, backgroundColor: palette[4], borderRadius: 7 }]
      },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } }
    });

    if (perf) {
      make("apiTrafficChart", {
        type: "bar",
        data: {
          labels: ["API Auth", "API Incidencias"],
          datasets: [{
            label: "Solicitudes totales",
            data: [safe(perf, "auth.totalRequests", 0), safe(perf, "incidents.totalRequests", 0)],
            backgroundColor: [palette[4], palette[0]],
            borderRadius: 7
          }]
        },
        options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });

      const buckets = ["2xx", "4xx", "5xx"].map((key) => safe(perf, `auth.statusBuckets.${key}`, 0) + safe(perf, `incidents.statusBuckets.${key}`, 0));
      make("httpCodesChart", {
        type: "doughnut",
        data: { labels: ["2xx", "4xx", "5xx"], datasets: [{ data: buckets, backgroundColor: [palette[1], palette[2], palette[3]], borderWidth: 0 }] },
        options: { cutout: "68%", plugins: { legend: { position: "bottom" } } }
      });
    }
  }

  function renderApiMetrics(perf) {
    if (!perf) return;

    const authLatency = safe(perf, "auth.latencySeries", []);
    const incLatency = safe(perf, "incidents.latencySeries", []);
    const pointCount = Math.max(authLatency.length, incLatency.length, 1);
    const labels = Array.from({ length: pointCount }, (_, index) => `#${index + 1}`);

    make("latencyChart", {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "API Auth", data: authLatency.map((p) => p.latency), borderColor: palette[4], tension: 0.35 },
          { label: "API Incidencias", data: incLatency.map((p) => p.latency), borderColor: palette[0], tension: 0.35 }
        ]
      },
      options: { scales: { x: { grid: { display: false } }, y: { beginAtZero: true, title: { display: true, text: "ms", color: text() } } } }
    });

    const authUptime = safe(perf, "auth.uptimePercent", 100);
    const incUptime = safe(perf, "incidents.uptimePercent", 100);
    const avgUptime = Number(((authUptime + incUptime) / 2).toFixed(2));
    make("uptimeChart", {
      type: "doughnut",
      data: { labels: ["Disponible", "Interrupciones"], datasets: [{ data: [avgUptime, Math.max(0, 100 - avgUptime)], backgroundColor: [palette[1], "#e6eaf0"], borderWidth: 0 }] },
      options: { cutout: "75%", plugins: { legend: { position: "bottom" } } }
    });

    const endpointCounts = { ...safe(perf, "auth.endpointCounts", {}), ...Object.fromEntries(
      Object.entries(safe(perf, "incidents.endpointCounts", {})).map(([key, value]) => [key, (safe(perf, "auth.endpointCounts", {})[key] || 0) + value])
    ) };
    const topEndpoints = Object.entries(endpointCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    make("endpointChart", {
      type: "bar",
      data: { labels: topEndpoints.map((e) => e[0]), datasets: [{ label: "Solicitudes", data: topEndpoints.map((e) => e[1]), backgroundColor: palette[0], borderRadius: 7 }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } }
    });

    make("errorRateChart", {
      type: "bar",
      data: {
        labels: ["API Auth", "API Incidencias"],
        datasets: [{
          label: "Tasa de errores",
          data: [safe(perf, "auth.errorRatePercent", 0), safe(perf, "incidents.errorRatePercent", 0)],
          backgroundColor: [palette[4], palette[3]],
          borderRadius: 7
        }]
      },
      options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { callback: (v) => `${v}%` } } } }
    });
  }

  function refreshTheme() {
    Object.keys(charts).forEach((id) => {
      charts[id].options.plugins.legend.labels.color = text();
      if (charts[id].options.scales) {
        Object.values(charts[id].options.scales).forEach((axis) => {
          if (axis.ticks) axis.ticks.color = text();
          if (axis.grid) axis.grid.color = grid();
          if (axis.border) axis.border.color = grid();
        });
      }
      charts[id].update();
    });
  }

  return { renderDashboard, renderApiMetrics, refreshTheme };
})();
