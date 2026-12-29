/**
 * Civic Plus - Central API Configuration & Fetch Helper
 * Update API_BASE_URL if deploying backend to another host or port.
 */
const IS_LOCAL_HOST = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_BASE_URL = IS_LOCAL_HOST
  ? "http://localhost:8080/api"
  : "https://civic-plus-api.onrender.com/api";

let cachedCsrfToken = null;
let cachedCsrfHeader = "X-XSRF-TOKEN";

function readCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh && cachedCsrfToken) {
    return { token: cachedCsrfToken, headerName: cachedCsrfHeader };
  }
  const response = await fetch(`${API_BASE_URL}/csrf`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" }
  });
  const payload = await safeParseJson(response);
  if (response.ok && payload && payload.data && payload.data.token) {
    cachedCsrfToken = payload.data.token;
    cachedCsrfHeader = payload.data.headerName || "X-XSRF-TOKEN";
    return { token: cachedCsrfToken, headerName: cachedCsrfHeader };
  }
  const cookieToken = readCookie("XSRF-TOKEN");
  if (cookieToken) {
    cachedCsrfToken = cookieToken;
    return { token: cachedCsrfToken, headerName: "X-XSRF-TOKEN" };
  }
  return { token: null, headerName: "X-XSRF-TOKEN" };
}

async function safeParseJson(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return null;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body = null,
    isFormData = false,
    includeCredentials = false,
    requireCsrf = false
  } = options;

  const headers = { Accept: "application/json" };
  if (body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (requireCsrf) {
    const csrf = await ensureCsrfToken(false);
    if (csrf.token) {
      headers[csrf.headerName] = csrf.token;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      credentials: includeCredentials ? "include" : "same-origin"
    });
  } catch {
    const err = new Error("Unable to reach the Civic Plus server. The backend may be waking up (free tier can take ~50s) — please wait a moment and try again.");
    err.status = 0;
    throw err;
  }

  // Retry once on stale CSRF token if needed
  if (response.status === 403 && requireCsrf) {
    const csrf = await ensureCsrfToken(true);
    if (csrf.token) {
      headers[csrf.headerName] = csrf.token;
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        credentials: includeCredentials ? "include" : "same-origin"
      });
    }
  }

  const payload = await safeParseJson(response);

  if (!response.ok || (payload && payload.success === false)) {
    const message = (payload && payload.message) || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.errors = (payload && payload.errors) || {};
    throw err;
  }

  return payload;
}

window.CivicApi = {
  BASE_URL: API_BASE_URL,
  ensureCsrfToken,
  request: apiRequest,
  get: (path, includeCredentials = false) =>
    apiRequest(path, { method: "GET", includeCredentials }),
  postJson: (path, data, includeCredentials = false, requireCsrf = false) =>
    apiRequest(path, { method: "POST", body: data, includeCredentials, requireCsrf }),
  postForm: (path, formData) =>
    apiRequest(path, { method: "POST", body: formData, isFormData: true }),
  patchJson: (path, data) =>
    apiRequest(path, { method: "PATCH", body: data, includeCredentials: true, requireCsrf: true })
};
