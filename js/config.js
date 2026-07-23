const SupportFlowConfig = (() => {
  const AUTH_API_URL = window.SUPPORTFLOW_AUTH_API_URL || "http://localhost:4001/api";
  const INCIDENTS_API_URL = window.SUPPORTFLOW_INCIDENTS_API_URL || "http://localhost:4002/api";

  function getToken() {
    return localStorage.getItem("sf_token");
  }

  function setToken(token) {
    if (token) localStorage.setItem("sf_token", token);
    else localStorage.removeItem("sf_token");
  }

  async function request(baseUrl, path, { method = "GET", body, isBlob = false, auth = true } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
      const token = getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (networkError) {
      throw new Error("No fue posible comunicarse con el servidor. Verifica que las APIs estén activas.");
    }

    if (response.status === 401 && auth) {
      setToken(null);
      localStorage.removeItem("sf_session");
      window.dispatchEvent(new CustomEvent("sf:unauthorized"));
    }

    if (isBlob) {
      if (!response.ok) {
        let message = "No fue posible generar el archivo.";
        try {
          const errorBody = await response.json();
          message = errorBody.message || message;
        } catch (_error) {
          // El cuerpo no era JSON; se conserva el mensaje genérico.
        }
        throw new Error(message);
      }
      return response.blob();
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.message || "No fue posible completar la solicitud.");
      error.details = payload.details;
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function buildQueryString(params = {}) {
    const query = Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join("&");
    return query ? `?${query}` : "";
  }

  const authApi = {
    get: (path, options) => request(AUTH_API_URL, path, { ...options, method: "GET" }),
    post: (path, body, options) => request(AUTH_API_URL, path, { ...options, method: "POST", body }),
    put: (path, body, options) => request(AUTH_API_URL, path, { ...options, method: "PUT", body }),
    delete: (path, options) => request(AUTH_API_URL, path, { ...options, method: "DELETE" })
  };

  const incidentsApi = {
    get: (path, options) => request(INCIDENTS_API_URL, path, { ...options, method: "GET" }),
    post: (path, body, options) => request(INCIDENTS_API_URL, path, { ...options, method: "POST", body }),
    put: (path, body, options) => request(INCIDENTS_API_URL, path, { ...options, method: "PUT", body }),
    delete: (path, options) => request(INCIDENTS_API_URL, path, { ...options, method: "DELETE" }),
    getBlob: (path, options) => request(INCIDENTS_API_URL, path, { ...options, method: "GET", isBlob: true })
  };

  return { authApi, incidentsApi, getToken, setToken, buildQueryString };
})();
