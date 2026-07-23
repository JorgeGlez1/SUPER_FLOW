const SupportFlowData = (() => {
  const { authApi, incidentsApi, setToken, buildQueryString } = SupportFlowConfig;

  const notifications = [
    { id: 1, title: "Bienvenido a SupportFlow", text: "Consulta el dashboard para ver la actividad reciente.", icon: "bi-bell", unread: true }
  ];

  function initNotifications() {
    if (!localStorage.getItem("sf_notifications")) {
      localStorage.setItem("sf_notifications", JSON.stringify(notifications));
    }
  }

  function getNotifications() {
    initNotifications();
    return JSON.parse(localStorage.getItem("sf_notifications"));
  }

  function saveNotifications(items) {
    localStorage.setItem("sf_notifications", JSON.stringify(items));
  }

  function mapUserRole(rol) {
    return rol;
  }

  function mapUser(raw) {
    return {
      id: raw.id,
      name: raw.nombre,
      email: raw.email,
      role: mapUserRole(raw.rol),
      status: raw.estado === "activo" ? "Activo" : "Inactivo",
      department: raw.departamento
    };
  }

  function mapIncident(raw) {
    return {
      id: raw.id,
      folio: raw.folio,
      title: raw.titulo,
      description: raw.descripcion,
      category: raw.categoria,
      priority: raw.prioridad,
      status: raw.estado,
      requester: raw.creadoPor ? raw.creadoPor.nombre : "",
      requesterEmail: raw.creadoPor ? raw.creadoPor.email : "",
      requesterId: raw.creadoPor ? raw.creadoPor.id : "",
      responsible: raw.asignadoA ? raw.asignadoA.nombre : "Sin asignar",
      responsibleId: raw.asignadoA ? raw.asignadoA.id : "",
      responsibleEmail: raw.asignadoA ? raw.asignadoA.email : "",
      createdAt: (raw.createdAt || "").slice(0, 10),
      updatedAt: (raw.updatedAt || "").slice(0, 10),
      comentarios: (raw.comentarios || []).map((c) => ({
        id: c.id,
        autor: c.autor.nombre,
        texto: c.texto,
        fecha: c.fecha
      })),
      historial: (raw.historial || []).map((h) => ({
        id: h.id,
        accion: h.accion,
        descripcion: h.descripcion,
        usuario: h.usuario.nombre,
        fecha: h.fecha
      }))
    };
  }

  // ----- Sesión -----
  function getSession() {
    return JSON.parse(localStorage.getItem("sf_session") || "null");
  }

  function saveSession(user, token) {
    setToken(token);
    localStorage.setItem("sf_session", JSON.stringify(user));
  }

  function clearSession() {
    setToken(null);
    localStorage.removeItem("sf_session");
  }

  async function login(email, password) {
    const response = await authApi.post("/auth/login", { email, password }, { auth: false });
    const user = mapUser(response.data.user);
    saveSession(user, response.data.token);
    return user;
  }

  async function register(nombre, email, password) {
    const response = await authApi.post("/auth/registro", { nombre, email, password }, { auth: false });
    const user = mapUser(response.data.user);
    saveSession(user, response.data.token);
    return user;
  }

  // ----- Perfil -----
  async function getProfile() {
    const response = await authApi.get("/usuarios/perfil");
    return mapUser(response.data);
  }

  async function updateProfile({ name, email }) {
    const response = await authApi.put("/usuarios/perfil", { nombre: name, email });
    return mapUser(response.data);
  }

  // ----- Usuarios (administración) -----
  async function getUsers({ search = "" } = {}) {
    const query = buildQueryString({ search, limit: 100 });
    const response = await authApi.get(`/usuarios${query}`);
    return response.data.map(mapUser);
  }

  async function createUser({ name, email, password, role, department }) {
    const registered = await authApi.post("/auth/registro", { nombre: name, email, password }, { auth: false });
    const createdId = registered.data.user.id;
    if (role !== "usuario" || department) {
      const response = await authApi.put(`/usuarios/${createdId}`, {
        rol: role,
        departamento: department
      });
      return mapUser(response.data);
    }
    return mapUser(registered.data.user);
  }

  async function updateUser(id, { name, email, role, status, department }) {
    const response = await authApi.put(`/usuarios/${id}`, {
      nombre: name,
      email,
      rol: role,
      estado: status === "Activo" ? "activo" : "inactivo",
      departamento: department
    });
    return mapUser(response.data);
  }

  async function deleteUser(id) {
    await authApi.delete(`/usuarios/${id}`);
  }

  // ----- Incidencias -----
  async function getIncidents() {
    const query = buildQueryString({ limit: 200, sortBy: "createdAt", sortOrder: "desc" });
    const response = await incidentsApi.get(`/incidencias${query}`);
    return response.data.map(mapIncident);
  }

  async function createIncident({ title, description, category, priority }) {
    const response = await incidentsApi.post("/incidencias", {
      titulo: title,
      descripcion: description,
      categoria: category,
      prioridad: priority
    });
    return mapIncident(response.data);
  }

  async function updateIncident(id, changes) {
    const payload = {};
    if (changes.title !== undefined) payload.titulo = changes.title;
    if (changes.description !== undefined) payload.descripcion = changes.description;
    if (changes.category !== undefined) payload.categoria = changes.category;
    if (changes.priority !== undefined) payload.prioridad = changes.priority;
    if (changes.status !== undefined) payload.estado = changes.status;
    if (changes.assignee !== undefined) {
      payload.asignadoA = changes.assignee
        ? { id: changes.assignee.id, nombre: changes.assignee.name, email: changes.assignee.email }
        : null;
    }
    const response = await incidentsApi.put(`/incidencias/${id}`, payload);
    return mapIncident(response.data);
  }

  async function deleteIncident(id) {
    await incidentsApi.delete(`/incidencias/${id}`);
  }

  async function addComment(id, texto) {
    const response = await incidentsApi.post(`/incidencias/${id}/comentarios`, { texto });
    return mapIncident(response.data);
  }

  // ----- Métricas -----
  async function getMetricsSummary() {
    const response = await incidentsApi.get("/metricas/resumen");
    return response.data;
  }

  async function getApiPerformance() {
    const [authMetrics, incidentMetrics] = await Promise.all([
      authApi.get("/metricas/rendimiento").catch(() => ({ data: null })),
      incidentsApi.get("/metricas/rendimiento").catch(() => ({ data: null }))
    ]);
    return {
      auth: authMetrics.data,
      incidents: incidentMetrics.data
    };
  }

  // ----- Reportes -----
  async function downloadReportPdf(filters = {}) {
    const query = buildQueryString(filters);
    const blob = await incidentsApi.getBlob(`/reportes/incidencias/pdf${query}`);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `supportflow-reporte-incidencias-${new Date().toISOString().slice(0, 10)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return {
    login,
    register,
    logout: clearSession,
    getSession,
    getProfile,
    updateProfile,
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    getIncidents,
    createIncident,
    updateIncident,
    deleteIncident,
    addComment,
    getMetricsSummary,
    getApiPerformance,
    downloadReportPdf,
    getNotifications,
    saveNotifications
  };
})();
