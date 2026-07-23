document.addEventListener("DOMContentLoaded", () => {
  const byId = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  const state = {
    user: null,
    page: "dashboard",
    currentPage: 1,
    pageSize: 10,
    sortKey: "createdAt",
    sortDirection: "desc",
    incidents: [],
    filtered: [],
    usersList: [],
    supportUsers: [],
    metricsSummary: null,
    apiPerformance: null
  };

  const pageTitles = {
    dashboard: ["Panel principal", "Dashboard"],
    incidents: ["Operación", "Gestión de incidencias"],
    newIncident: ["Operación", "Nueva incidencia"],
    users: ["Administración", "Usuarios"],
    apiMetrics: ["Monitoreo", "Rendimiento de APIs"],
    reports: ["Documentos", "Reportes PDF"],
    profile: ["Cuenta", "Mi perfil"]
  };

  const roleLabel = (role) => ({ admin: "Administrador", soporte: "Soporte", usuario: "Usuario" }[role] || role);

  function showToast(title, message, type = "primary") {
    const id = `toast-${Date.now()}`;
    byId("toastContainer").insertAdjacentHTML("beforeend", `
      <div id="${id}" class="toast" role="alert">
        <div class="toast-header">
          <span class="rounded me-2 bg-${type}" style="width:10px;height:10px"></span>
          <strong class="me-auto">${escapeHtml(title)}</strong>
          <small>Ahora</small>
          <button class="btn-close" data-bs-dismiss="toast"></button>
        </div>
        <div class="toast-body">${escapeHtml(message)}</div>
      </div>`);
    const element = byId(id);
    new bootstrap.Toast(element, { delay: 4000 }).show();
    element.addEventListener("hidden.bs.toast", () => element.remove());
  }

  function showLogin() {
    byId("loginView").classList.remove("d-none");
    byId("appView").classList.add("d-none");
  }

  function applyUser() {
    const u = state.user;
    const initial = u.name.charAt(0).toUpperCase();
    ["sidebarAvatar", "topAvatar", "profileAvatar"].forEach((id) => (byId(id).textContent = initial));
    byId("sidebarUserName").textContent = u.name;
    byId("sidebarUserRole").textContent = roleLabel(u.role);
    byId("topUserName").textContent = u.name;
    byId("topUserRole").textContent = roleLabel(u.role);
    byId("profileName").textContent = u.name;
    byId("profileEmail").textContent = u.email;
    byId("profileRole").textContent = roleLabel(u.role);
    byId("profileNameInput").value = u.name;
    byId("profileEmailInput").value = u.email;
    byId("profileRoleInput").value = roleLabel(u.role);
    all(".admin-only").forEach((el) => el.classList.toggle("d-none", u.role !== "admin"));
    all(".staff-only").forEach((el) => el.classList.toggle("d-none", u.role === "usuario"));
  }

  async function showApp() {
    byId("loginView").classList.add("d-none");
    byId("appView").classList.remove("d-none");
    applyUser();
    try {
      await loadIncidents();
      await loadSupportUsers();
      renderAll();
      await navigate(state.user.role === "usuario" ? "incidents" : "dashboard");
    } catch (error) {
      showToast("Error al cargar datos", error.message, "danger");
    }
  }

  function openSidebar() {
    byId("sidebar").classList.add("show");
    byId("sidebarBackdrop").classList.add("show");
  }
  function closeSidebar() {
    byId("sidebar").classList.remove("show");
    byId("sidebarBackdrop").classList.remove("show");
  }

  async function navigate(page) {
    if (!state.user) return;
    const role = state.user.role;
    if (role === "usuario" && ["dashboard", "users", "apiMetrics", "reports"].includes(page)) page = "incidents";
    if (role === "soporte" && ["users", "apiMetrics"].includes(page)) page = "incidents";

    state.page = page;
    all(".page-section").forEach((section) => section.classList.remove("active"));
    byId(`${page}Page`).classList.add("active");
    all(".nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.page === page));
    byId("pageBreadcrumb").textContent = pageTitles[page][0];
    byId("pageHeaderTitle").textContent = pageTitles[page][1];
    closeSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (page === "dashboard") await refreshDashboardData();
    if (page === "apiMetrics") await refreshApiMetricsData();
    if (page === "users") {
      await loadUsersAdmin();
      renderUsers();
    }
  }

  function statusBadge(value) {
    const map = { Pendiente: "warning", "En proceso": "primary", Resuelta: "success", Cancelada: "secondary", Baja: "success", Media: "info", Alta: "warning", Crítica: "danger" };
    return `<span class="status-pill ${map[value] || "secondary"}">${escapeHtml(value)}</span>`;
  }

  function httpBadge(code) {
    const cls = String(code).startsWith("2") ? "success" : String(code).startsWith("4") ? "warning" : "danger";
    return `<span class="status-pill ${cls}">${code}</span>`;
  }

  // ----- Carga de datos -----
  async function loadIncidents() {
    state.incidents = await SupportFlowData.getIncidents();
  }

  async function loadSupportUsers() {
    if (state.user.role === "usuario") {
      state.supportUsers = [];
      return;
    }
    try {
      const users = await SupportFlowData.getUsers({});
      state.supportUsers = users.filter((u) => u.role === "soporte" || u.role === "admin");
    } catch (error) {
      state.supportUsers = [];
    }
  }

  async function loadUsersAdmin() {
    if (state.user.role !== "admin") return;
    state.usersList = await SupportFlowData.getUsers({});
  }

  async function loadMetricsSummary() {
    if (state.user.role === "usuario") return;
    state.metricsSummary = await SupportFlowData.getMetricsSummary();
  }

  async function refreshDashboardData() {
    try {
      await loadMetricsSummary();
      if (state.user.role === "admin") {
        state.apiPerformance = await SupportFlowData.getApiPerformance();
      }
      renderMetricCards();
      renderServices();
      SupportFlowCharts.renderDashboard(state.metricsSummary, state.apiPerformance);
    } catch (error) {
      showToast("No fue posible cargar el dashboard", error.message, "danger");
    }
  }

  async function refreshApiMetricsData() {
    try {
      state.apiPerformance = await SupportFlowData.getApiPerformance();
      renderApiMetricsCards();
      renderApiLogs();
      SupportFlowCharts.renderApiMetrics(state.apiPerformance);
    } catch (error) {
      showToast("No fue posible cargar las métricas de rendimiento", error.message, "danger");
    }
  }

  // ----- Dashboard -----
  function renderMetricCards() {
    const t = state.metricsSummary && state.metricsSummary.totales;
    if (!t) return;
    const metrics = [
      { label: "Total de incidencias", value: t.total, icon: "bi-ticket-detailed", class: "primary" },
      { label: "Pendientes", value: t.pendientes, icon: "bi-hourglass-split", class: "warning" },
      { label: "En proceso", value: t.enProceso, icon: "bi-arrow-repeat", class: "info" },
      { label: "Resueltas", value: t.resueltas, icon: "bi-check-circle", class: "success" },
      { label: "Críticas", value: t.criticas, icon: "bi-exclamation-triangle", class: "danger" },
      { label: "Resolución promedio", value: `${t.resolucionPromedioHoras} h`, icon: "bi-stopwatch", class: "primary" }
    ];
    byId("metricCards").innerHTML = metrics.map((m) => `
      <div class="col-12 col-sm-6 col-xl-2">
        <article class="metric-card">
          <div class="metric-icon ${m.class}"><i class="bi ${m.icon}"></i></div>
          <div><div class="metric-value">${m.value}</div><div class="metric-label">${m.label}</div></div>
        </article>
      </div>`).join("");
  }

  function renderRecentActivity() {
    byId("recentActivity").innerHTML = state.incidents
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 6)
      .map((i) => `
        <div class="activity-item">
          <div class="activity-icon"><i class="bi bi-ticket"></i></div>
          <div class="activity-content"><strong>${escapeHtml(i.title)}</strong><span>${escapeHtml(i.folio)} · Actualizada ${i.updatedAt}</span></div>
          ${statusBadge(i.status)}
        </div>`).join("");
  }

  function renderServices() {
    const perf = state.apiPerformance;
    const services = [
      {
        name: "API de autenticación",
        value: perf && perf.auth ? perf.auth.uptimePercent : 100,
        latency: perf && perf.auth ? `${perf.auth.averageLatencyMs} ms` : "Sin datos aún"
      },
      {
        name: "API de incidencias",
        value: perf && perf.incidents ? perf.incidents.uptimePercent : 100,
        latency: perf && perf.incidents ? `${perf.incidents.averageLatencyMs} ms` : "Sin datos aún"
      }
    ];
    byId("servicesStatus").innerHTML = services.map((s) => `
      <div class="service-row">
        <div class="service-row-top"><div><strong>${s.name}</strong><br><small>Latencia ${s.latency}</small></div><span class="status-pill success">Operativo</span></div>
        <div class="progress progress-thin"><div class="progress-bar bg-success" style="width:${s.value}%"></div></div>
      </div>`).join("");
  }

  // ----- Incidencias -----
  function applyIncidentFilters() {
    const search = byId("incidentSearch").value.trim().toLowerCase();
    const status = byId("statusFilter").value;
    const priority = byId("priorityFilter").value;
    const category = byId("categoryFilter").value;
    let data = state.incidents.filter((i) => {
      const text = `${i.folio} ${i.title} ${i.requester} ${i.responsible} ${i.category}`.toLowerCase();
      return (!search || text.includes(search)) && (!status || i.status === status) && (!priority || i.priority === priority) && (!category || i.category === category);
    });
    data.sort((a, b) => {
      const av = a[state.sortKey], bv = b[state.sortKey];
      return state.sortDirection === "asc"
        ? String(av).localeCompare(String(bv), undefined, { numeric: true })
        : String(bv).localeCompare(String(av), undefined, { numeric: true });
    });
    state.filtered = data;
    const pages = Math.max(1, Math.ceil(data.length / state.pageSize));
    if (state.currentPage > pages) state.currentPage = pages;
    renderIncidentsTable();
  }

  function renderIncidentsTable() {
    const start = (state.currentPage - 1) * state.pageSize;
    const items = state.filtered.slice(start, start + state.pageSize);
    byId("incidentsTableBody").innerHTML = items.length ? items.map((i) => `
      <tr>
        <td><strong>${escapeHtml(i.folio)}</strong></td>
        <td><div class="incident-title"><strong>${escapeHtml(i.title)}</strong><span>${escapeHtml(i.description)}</span></div></td>
        <td>${escapeHtml(i.category)}</td>
        <td>${statusBadge(i.priority)}</td>
        <td>${statusBadge(i.status)}</td>
        <td>${escapeHtml(i.responsible)}</td>
        <td>${i.createdAt}</td>
        <td class="text-end action-buttons">
          <button class="btn btn-sm btn-soft view-incident" data-id="${i.id}" title="Editar"><i class="bi bi-pencil"></i></button>
          ${state.user.role === "admin" ? `<button class="btn btn-sm btn-soft text-danger delete-incident" data-id="${i.id}" title="Eliminar"><i class="bi bi-trash"></i></button>` : ""}
        </td>
      </tr>`).join("") : `<tr><td colspan="8" class="text-center py-5 text-secondary"><i class="bi bi-search fs-2 d-block mb-2"></i>No se encontraron incidencias.</td></tr>`;

    const total = state.filtered.length;
    const end = Math.min(start + state.pageSize, total);
    byId("incidentResultsCount").textContent = `${total} resultado${total === 1 ? "" : "s"}`;
    byId("paginationInfo").textContent = total ? `Mostrando ${start + 1} a ${end} de ${total}` : "Sin resultados";
    renderPagination();
    bindTableActions();
  }

  function renderPagination() {
    const pages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    let html = `<li class="page-item ${state.currentPage === 1 ? "disabled" : ""}"><button class="page-link" data-page-num="${state.currentPage - 1}"><i class="bi bi-chevron-left"></i></button></li>`;
    for (let p = 1; p <= pages; p += 1) html += `<li class="page-item ${p === state.currentPage ? "active" : ""}"><button class="page-link" data-page-num="${p}">${p}</button></li>`;
    html += `<li class="page-item ${state.currentPage === pages ? "disabled" : ""}"><button class="page-link" data-page-num="${state.currentPage + 1}"><i class="bi bi-chevron-right"></i></button></li>`;
    byId("pagination").innerHTML = html;
    all("[data-page-num]").forEach((btn) => btn.addEventListener("click", () => {
      const p = Number(btn.dataset.pageNum);
      if (p >= 1 && p <= pages) {
        state.currentPage = p;
        renderIncidentsTable();
      }
    }));
  }

  function bindTableActions() {
    all(".view-incident").forEach((btn) => btn.addEventListener("click", () => openIncidentModal(btn.dataset.id)));
    all(".delete-incident").forEach((btn) => btn.addEventListener("click", () => deleteIncident(btn.dataset.id)));
  }

  function populateResponsibleSelect(selectedId) {
    const select = byId("editResponsible");
    const options = ['<option value="">Sin asignar</option>'].concat(
      state.supportUsers.map((u) => `<option value="${u.id}" ${u.id === selectedId ? "selected" : ""}>${escapeHtml(u.name)} (${roleLabel(u.role)})</option>`)
    );
    select.innerHTML = options.join("");
  }

  function renderIncidentComments(incident) {
    const container = byId("incidentComments");
    if (!incident.comentarios.length) {
      container.innerHTML = '<div class="empty-state">Aún no hay comentarios.</div>';
      return;
    }
    container.innerHTML = incident.comentarios.map((c) => `
      <div class="comment-item">
        <strong>${escapeHtml(c.autor)}</strong>
        <span>${escapeHtml(c.texto)}</span>
        <small>${new Date(c.fecha).toLocaleString("es-MX")}</small>
      </div>`).join("");
  }

  function renderIncidentHistory(incident) {
    const container = byId("incidentHistory");
    if (!incident.historial.length) {
      container.innerHTML = '<div class="empty-state">Sin movimientos registrados.</div>';
      return;
    }
    container.innerHTML = incident.historial.slice().reverse().map((h) => `
      <div class="history-item">
        <strong>${escapeHtml(h.accion)}</strong>
        <span>${escapeHtml(h.descripcion)} · ${escapeHtml(h.usuario)} · ${new Date(h.fecha).toLocaleString("es-MX")}</span>
      </div>`).join("");
  }

  function openIncidentModal(id) {
    const incident = state.incidents.find((i) => i.id === id);
    if (!incident) return;
    byId("editIncidentId").value = incident.id;
    byId("editTitle").value = incident.title;
    byId("editStatus").value = incident.status;
    byId("editPriority").value = incident.priority;
    byId("editDescription").value = incident.description;
    populateResponsibleSelect(incident.responsibleId);
    renderIncidentComments(incident);
    renderIncidentHistory(incident);
    byId("newCommentText").value = "";
    bootstrap.Modal.getOrCreateInstance(byId("incidentModal")).show();
  }

  async function deleteIncident(id) {
    if (!confirm("¿Deseas eliminar esta incidencia?")) return;
    try {
      await SupportFlowData.deleteIncident(id);
      await loadIncidents();
      renderAll();
      showToast("Incidencia eliminada", "El registro se eliminó correctamente.", "danger");
    } catch (error) {
      showToast("No fue posible eliminar", error.message, "danger");
    }
  }

  async function saveNewIncident(e) {
    e.preventDefault();
    const title = byId("newTitle").value.trim();
    const description = byId("newDescription").value.trim();
    byId("newTitle").classList.toggle("is-invalid", title.length < 5);
    byId("newDescription").classList.toggle("is-invalid", description.length < 20);
    if (title.length < 5 || description.length < 20) {
      showToast("Datos incompletos", "Revisa el título y la descripción.", "danger");
      return;
    }
    try {
      const incident = await SupportFlowData.createIncident({
        title,
        description,
        category: byId("newCategory").value,
        priority: byId("newPriority").value
      });
      e.target.reset();
      byId("descriptionCounter").textContent = "0 / 500";
      byId("selectedFileName").textContent = "";
      await loadIncidents();
      renderAll();
      navigate("incidents");
      showToast("Incidencia registrada", `Se creó el folio ${incident.folio}.`, "success");
      addRealtimeNotification("Nueva incidencia registrada", `${title} fue agregada al sistema.`, "bi-ticket-detailed");
    } catch (error) {
      showToast("No fue posible registrar la incidencia", error.message, "danger");
    }
  }

  // ----- Usuarios -----
  function renderUsers() {
    const term = byId("userSearch").value.trim().toLowerCase();
    const users = state.usersList.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(term));
    byId("usersGrid").innerHTML = users.map((u) => `
      <div class="col-12 col-md-6 col-xl-4">
        <article class="panel-card user-card">
          <div class="user-card-head">
            <div class="avatar avatar-md">${escapeHtml(u.name.charAt(0))}</div>
            <div class="overflow-hidden"><strong class="text-truncate">${escapeHtml(u.name)}</strong><span class="text-truncate">${escapeHtml(u.email)}</span><span>${escapeHtml(u.department || "")}</span></div>
          </div>
          <div class="user-card-meta"><span class="status-pill ${u.role === "admin" ? "primary" : u.role === "soporte" ? "info" : "secondary"}">${roleLabel(u.role)}</span><span class="status-pill ${u.status === "Activo" ? "success" : "danger"}">${u.status}</span></div>
          <div class="user-card-actions">
            <button class="btn btn-sm btn-soft edit-user" data-id="${u.id}"><i class="bi bi-pencil"></i> Editar</button>
            <button class="btn btn-sm btn-soft text-danger delete-user" data-id="${u.id}"><i class="bi bi-trash"></i> Eliminar</button>
          </div>
        </article>
      </div>`).join("");
    all(".edit-user").forEach((btn) => btn.addEventListener("click", () => openUserModal(btn.dataset.id)));
    all(".delete-user").forEach((btn) => btn.addEventListener("click", () => removeUser(btn.dataset.id)));
  }

  function openUserModal(id) {
    const isEdit = Boolean(id);
    byId("userModalTitle").textContent = isEdit ? "Editar usuario" : "Nuevo usuario";
    byId("userForm").reset();
    byId("editUserId").value = id || "";
    byId("userPasswordGroup").classList.toggle("d-none", isEdit);
    byId("userPassword").required = !isEdit;

    if (isEdit) {
      const user = state.usersList.find((u) => u.id === id);
      if (!user) return;
      byId("userName").value = user.name;
      byId("userEmail").value = user.email;
      byId("userRole").value = user.role;
      byId("userStatus").value = user.status;
      byId("userDepartment").value = user.department || "";
    } else {
      byId("userRole").value = "usuario";
      byId("userStatus").value = "Activo";
    }
    bootstrap.Modal.getOrCreateInstance(byId("userModal")).show();
  }

  async function removeUser(id) {
    if (!confirm("¿Deseas eliminar este usuario?")) return;
    try {
      await SupportFlowData.deleteUser(id);
      await loadUsersAdmin();
      renderUsers();
      showToast("Usuario eliminado", "La cuenta se eliminó correctamente.", "danger");
    } catch (error) {
      showToast("No fue posible eliminar el usuario", error.message, "danger");
    }
  }

  // ----- Rendimiento de APIs -----
  function renderApiMetricsCards() {
    const perf = state.apiPerformance;
    if (!perf) return;
    const totalRequests = (perf.auth ? perf.auth.totalRequests : 0) + (perf.incidents ? perf.incidents.totalRequests : 0);
    const avgLatency = Math.round((((perf.auth && perf.auth.averageLatencyMs) || 0) + ((perf.incidents && perf.incidents.averageLatencyMs) || 0)) / 2);
    const avgUptime = ((((perf.auth && perf.auth.uptimePercent) || 100) + ((perf.incidents && perf.incidents.uptimePercent) || 100)) / 2).toFixed(1);
    const avgError = ((((perf.auth && perf.auth.errorRatePercent) || 0) + ((perf.incidents && perf.incidents.errorRatePercent) || 0)) / 2).toFixed(1);
    const metrics = [
      { label: "Solicitudes totales", value: totalRequests, icon: "bi-arrow-left-right", class: "primary" },
      { label: "Latencia promedio", value: `${avgLatency} ms`, icon: "bi-speedometer2", class: "info" },
      { label: "Disponibilidad", value: `${avgUptime}%`, icon: "bi-activity", class: "success" },
      { label: "Errores", value: `${avgError}%`, icon: "bi-exclamation-octagon", class: "danger" }
    ];
    byId("apiMetricCards").innerHTML = metrics.map((m) => `<div class="col-12 col-sm-6 col-xl-3"><article class="metric-card"><div class="metric-icon ${m.class}"><i class="bi ${m.icon}"></i></div><div><div class="metric-value">${m.value}</div><div class="metric-label">${m.label}</div></div></article></div>`).join("");
  }

  function renderApiLogs() {
    const perf = state.apiPerformance;
    if (!perf) {
      byId("apiLogsBody").innerHTML = "";
      return;
    }
    const logs = [...((perf.auth && perf.auth.recentLogs) || []), ...((perf.incidents && perf.incidents.recentLogs) || [])]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 20);
    byId("apiLogsBody").innerHTML = logs.map((log) => `
      <tr><td>${new Date(log.time).toLocaleTimeString("es-MX")}</td><td>${escapeHtml(log.service)}</td><td><span class="api-method ${log.method.toLowerCase()}">${log.method}</span></td><td><code>${escapeHtml(log.endpoint)}</code></td><td>${httpBadge(log.status)}</td><td>${log.latency} ms</td><td>${escapeHtml(log.user)}</td></tr>`).join("");
  }

  // ----- Notificaciones (locales) -----
  function renderNotifications() {
    const items = SupportFlowData.getNotifications();
    byId("notificationDot").classList.toggle("d-none", !items.some((n) => n.unread));
    byId("notificationList").innerHTML = items.map((n) => `
      <div class="notification-item ${n.unread ? "fw-semibold" : ""}">
        <div class="notification-icon"><i class="bi ${n.icon}"></i></div>
        <div><strong>${escapeHtml(n.title)}</strong><span>${escapeHtml(n.text)}</span></div>
      </div>`).join("");
  }

  function addRealtimeNotification(title, text, icon = "bi-bell") {
    const list = SupportFlowData.getNotifications();
    list.unshift({ id: Date.now(), title, text, icon, unread: true });
    SupportFlowData.saveNotifications(list.slice(0, 8));
    renderNotifications();
  }

  function renderAll() {
    byId("incidentMenuCount").textContent = state.incidents.length;
    renderRecentActivity();
    renderServices();
    renderNotifications();
    applyIncidentFilters();
  }

  function exportCsv() {
    const headers = ["Folio", "Título", "Categoría", "Prioridad", "Estado", "Responsable", "Fecha"];
    const rows = state.filtered.map((i) => [i.folio, i.title, i.category, i.priority, i.status, i.responsible, i.createdAt]);
    const csv = [headers, ...rows].map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "incidencias.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function toggleTheme() {
    const html = document.documentElement;
    const dark = html.getAttribute("data-bs-theme") === "dark";
    html.setAttribute("data-bs-theme", dark ? "light" : "dark");
    byId("themeToggle").innerHTML = `<i class="bi ${dark ? "bi-moon-stars" : "bi-sun"}"></i>`;
    localStorage.setItem("sf_theme", dark ? "light" : "dark");
    setTimeout(() => SupportFlowCharts.refreshTheme(), 30);
  }

  function logout() {
    SupportFlowData.logout();
    state.user = null;
    state.incidents = [];
    state.usersList = [];
    state.supportUsers = [];
    state.metricsSummary = null;
    state.apiPerformance = null;
    showLogin();
  }

  window.addEventListener("sf:unauthorized", () => {
    if (!state.user) return;
    logout();
    showToast("Sesión expirada", "Vuelve a iniciar sesión para continuar.", "danger");
  });

  // ----- Login / Registro -----
  byId("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = byId("loginEmail").value.trim();
    const password = byId("loginPassword").value;
    document.querySelector(".login-text").classList.add("d-none");
    document.querySelector(".login-loading").classList.remove("d-none");
    try {
      const user = await SupportFlowData.login(email, password);
      byId("loginAlert").classList.add("d-none");
      state.user = user;
      await showApp();
    } catch (error) {
      byId("loginAlert").textContent = error.message || "Correo o contraseña incorrectos.";
      byId("loginAlert").classList.remove("d-none");
    } finally {
      document.querySelector(".login-text").classList.remove("d-none");
      document.querySelector(".login-loading").classList.add("d-none");
    }
  });

  byId("togglePassword").addEventListener("click", () => {
    const input = byId("loginPassword");
    input.type = input.type === "password" ? "text" : "password";
    byId("togglePassword").innerHTML = `<i class="bi ${input.type === "password" ? "bi-eye" : "bi-eye-slash"}"></i>`;
  });

  byId("showRegisterBtn").addEventListener("click", () => {
    byId("registerForm").reset();
    byId("registerAlert").classList.add("d-none");
    bootstrap.Modal.getOrCreateInstance(byId("registerModal")).show();
  });

  byId("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    document.querySelector(".register-text").classList.add("d-none");
    document.querySelector(".register-loading").classList.remove("d-none");
    try {
      const user = await SupportFlowData.register(
        byId("registerName").value.trim(),
        byId("registerEmail").value.trim(),
        byId("registerPassword").value
      );
      bootstrap.Modal.getInstance(byId("registerModal")).hide();
      state.user = user;
      await showApp();
      showToast("Cuenta creada", `Bienvenido, ${user.name}.`, "success");
    } catch (error) {
      byId("registerAlert").textContent = error.message || "No fue posible crear la cuenta.";
      byId("registerAlert").classList.remove("d-none");
    } finally {
      document.querySelector(".register-text").classList.remove("d-none");
      document.querySelector(".register-loading").classList.add("d-none");
    }
  });

  // ----- Navegación -----
  all(".nav-item,.quick-page").forEach((btn) => btn.addEventListener("click", () => navigate(btn.dataset.page)));
  byId("openSidebar").addEventListener("click", openSidebar);
  byId("closeSidebar").addEventListener("click", closeSidebar);
  byId("sidebarBackdrop").addEventListener("click", closeSidebar);
  byId("themeToggle").addEventListener("click", toggleTheme);
  byId("logoutBtn").addEventListener("click", logout);
  byId("logoutDropdown").addEventListener("click", logout);

  // ----- Filtros de incidencias -----
  ["incidentSearch", "statusFilter", "priorityFilter", "categoryFilter"].forEach((id) => {
    byId(id).addEventListener(id === "incidentSearch" ? "input" : "change", () => {
      state.currentPage = 1;
      applyIncidentFilters();
    });
  });
  byId("clearFilters").addEventListener("click", () => {
    ["incidentSearch", "statusFilter", "priorityFilter", "categoryFilter"].forEach((id) => (byId(id).value = ""));
    state.currentPage = 1;
    applyIncidentFilters();
  });
  byId("pageSize").addEventListener("change", () => {
    state.pageSize = Number(byId("pageSize").value);
    state.currentPage = 1;
    applyIncidentFilters();
  });
  all(".data-table thead th[data-sort]").forEach((th) => th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sortKey === key) state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
    else {
      state.sortKey = key;
      state.sortDirection = "asc";
    }
    applyIncidentFilters();
  }));
  byId("exportCsvBtn").addEventListener("click", exportCsv);

  // ----- Nueva incidencia -----
  byId("newDescription").addEventListener("input", () => {
    byId("newDescription").value = byId("newDescription").value.slice(0, 500);
    byId("descriptionCounter").textContent = `${byId("newDescription").value.length} / 500`;
  });
  byId("evidenceInput").addEventListener("change", () => {
    const file = byId("evidenceInput").files[0];
    byId("selectedFileName").textContent = file ? `Archivo: ${file.name}` : "";
  });
  byId("newIncidentForm").addEventListener("submit", saveNewIncident);

  // ----- Edición de incidencia -----
  byId("saveIncidentChanges").addEventListener("click", async () => {
    const id = byId("editIncidentId").value;
    const responsibleId = byId("editResponsible").value;
    const assignee = responsibleId ? state.supportUsers.find((u) => u.id === responsibleId) : null;
    try {
      await SupportFlowData.updateIncident(id, {
        title: byId("editTitle").value.trim(),
        status: byId("editStatus").value,
        priority: byId("editPriority").value,
        description: byId("editDescription").value.trim(),
        assignee: assignee ? { id: assignee.id, name: assignee.name, email: assignee.email } : null
      });
      bootstrap.Modal.getInstance(byId("incidentModal")).hide();
      await loadIncidents();
      renderAll();
      showToast("Cambios guardados", "La incidencia se actualizó correctamente.", "success");
    } catch (error) {
      showToast("No fue posible guardar los cambios", error.message, "danger");
    }
  });

  byId("addCommentBtn").addEventListener("click", async () => {
    const id = byId("editIncidentId").value;
    const text = byId("newCommentText").value.trim();
    if (!text) return;
    try {
      const updated = await SupportFlowData.addComment(id, text);
      const index = state.incidents.findIndex((i) => i.id === id);
      if (index >= 0) state.incidents[index] = updated;
      renderIncidentComments(updated);
      renderIncidentHistory(updated);
      byId("newCommentText").value = "";
    } catch (error) {
      showToast("No fue posible agregar el comentario", error.message, "danger");
    }
  });

  // ----- Usuarios -----
  byId("userSearch").addEventListener("input", renderUsers);
  byId("addUserBtn").addEventListener("click", () => openUserModal());
  byId("userForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = byId("editUserId").value;
    const payload = {
      name: byId("userName").value.trim(),
      email: byId("userEmail").value.trim(),
      role: byId("userRole").value,
      status: byId("userStatus").value,
      department: byId("userDepartment").value.trim()
    };
    try {
      if (id) {
        await SupportFlowData.updateUser(id, payload);
      } else {
        await SupportFlowData.createUser({ ...payload, password: byId("userPassword").value });
      }
      bootstrap.Modal.getInstance(byId("userModal")).hide();
      await loadUsersAdmin();
      await loadSupportUsers();
      renderUsers();
      showToast("Usuario guardado", "Los datos del usuario se guardaron correctamente.", "success");
    } catch (error) {
      showToast("No fue posible guardar el usuario", error.message, "danger");
    }
  });

  // ----- Dashboard / métricas -----
  byId("refreshDashboard").addEventListener("click", async () => {
    await refreshDashboardData();
    showToast("Dashboard actualizado", "Las métricas fueron recalculadas.", "success");
  });
  byId("dashboardPeriod").addEventListener("change", () => refreshDashboardData());
  byId("refreshApiMetrics").addEventListener("click", async () => {
    await refreshApiMetricsData();
    showToast("Métricas actualizadas", "Se consultaron nuevamente los servicios.", "success");
  });

  // ----- Reportes PDF -----
  byId("generatePdfBtn").addEventListener("click", async () => {
    try {
      await SupportFlowPDF.generate({
        from: byId("reportFrom").value,
        to: byId("reportTo").value,
        status: byId("reportStatus").value
      });
      showToast("PDF generado", "El documento corporativo se descargó correctamente.", "success");
    } catch (error) {
      showToast("No fue posible generar el PDF", error.message, "danger");
    }
  });

  // ----- Perfil -----
  byId("profileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const updated = await SupportFlowData.updateProfile({
        name: byId("profileNameInput").value.trim(),
        email: byId("profileEmailInput").value.trim()
      });
      state.user = { ...state.user, ...updated };
      localStorage.setItem("sf_session", JSON.stringify(state.user));
      applyUser();
      showToast("Perfil actualizado", "Los datos de tu cuenta fueron guardados.", "success");
    } catch (error) {
      showToast("No fue posible actualizar el perfil", error.message, "danger");
    }
  });

  byId("markNotificationsRead").addEventListener("click", () => {
    const items = SupportFlowData.getNotifications().map((n) => ({ ...n, unread: false }));
    SupportFlowData.saveNotifications(items);
    renderNotifications();
  });

  // ----- Arranque -----
  const savedTheme = localStorage.getItem("sf_theme") || "light";
  document.documentElement.setAttribute("data-bs-theme", savedTheme);
  byId("themeToggle").innerHTML = `<i class="bi ${savedTheme === "dark" ? "bi-sun" : "bi-moon-stars"}"></i>`;

  const existingSession = SupportFlowData.getSession();
  if (existingSession && SupportFlowConfig.getToken()) {
    state.user = existingSession;
    showApp();
  } else {
    showLogin();
  }
});
