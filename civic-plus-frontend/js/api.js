/**
 * Civic Plus — Central API Configuration & Resilient Fetch Helper
 * Automatically retries transient wake-up / gateway errors on GET requests
 * so Render free-tier cold starts resolve cleanly instead of failing immediately.
 */
const IS_LOCAL_HOST = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_BASE_URL = IS_LOCAL_HOST
  ? "http://localhost:8080/api"
  : "https://civic-plus-api.onrender.com/api";

const RETRYABLE_STATUSES = new Set([502, 503, 504, 520, 521, 522, 523, 524]);
const WAKE_UP_MESSAGE =
  "Unable to reach the Civic Pluse server. The backend may be waking up (free tier can take ~50s) — please wait a moment and try again.";

const AUTH_TOKEN_KEY = "cp_admin_bearer_token";
const ADMIN_CACHE_PREFIX = "cp_admin_cache_";
let cachedCsrfToken = null;
let cachedCsrfHeader = "X-XSRF-TOKEN";
let memoryAuthToken = null;

function cacheClearAll() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(ADMIN_CACHE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach(k => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors in strict privacy browsers
  }
}

function cacheGet(key, maxAgeMs = 120000) {
  try {
    const raw = window.sessionStorage.getItem(ADMIN_CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry.ts !== "number") return null;
    if (maxAgeMs > 0 && (Date.now() - entry.ts) > maxAgeMs) return null;
    return entry.data;
  } catch {
    return null;
  }
}

function cacheSet(key, data) {
  try {
    window.sessionStorage.setItem(
      ADMIN_CACHE_PREFIX + key,
      JSON.stringify({ ts: Date.now(), data })
    );
  } catch {
    // Ignore quota/storage errors
  }
}

function prewarmBackend() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    fetch(`${API_BASE_URL}/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal
    })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  } catch {
    // Never interrupt login flow
  }
}

function getAuthToken() {
  if (memoryAuthToken) return memoryAuthToken;
  try {
    const stored = window.sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (stored) {
      memoryAuthToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage access errors in strict privacy browsers
  }
  return null;
}

function setAuthToken(token) {
  memoryAuthToken = token || null;
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage access errors in strict privacy browsers
  }
}

function clearAuthToken() {
  setAuthToken(null);
  cacheClearAll();
}

function getAuthHeaders(extra = {}) {
  const headers = { ...extra };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function readCookie(name) {
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^;]*)")
  );
  return match ? decodeURIComponent(match[1]) : null;
}

async function fetchWithTimeout(url, fetchOptions, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...fetchOptions, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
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

async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh && cachedCsrfToken) {
    return { token: cachedCsrfToken, headerName: cachedCsrfHeader };
  }
  try {
    const payload = await apiRequest("/csrf", {
      method: "GET",
      includeCredentials: true,
      retries: 1,
      timeoutMs: 45000
    });
    if (payload && payload.data && payload.data.token) {
      cachedCsrfToken = payload.data.token;
      cachedCsrfHeader = payload.data.headerName || "X-XSRF-TOKEN";
      return { token: cachedCsrfToken, headerName: cachedCsrfHeader };
    }
  } catch (err) {
    console.error("[CivicApi] CSRF token fetch failed:", err);
  }
  const cookieToken = readCookie("XSRF-TOKEN");
  if (cookieToken) {
    cachedCsrfToken = cookieToken;
    return { token: cachedCsrfToken, headerName: "X-XSRF-TOKEN" };
  }
  return { token: null, headerName: "X-XSRF-TOKEN" };
}

async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body = null,
    isFormData = false,
    includeCredentials = false,
    requireCsrf = false,
    retries = method === "GET" ? 2 : 0,
    timeoutMs = method === "GET" ? 45000 : 60000,
    onRetry = null
  } = options;

  const headers = { Accept: "application/json" };
  if (body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const bearerToken = includeCredentials ? getAuthToken() : null;
  if (bearerToken) {
    headers["Authorization"] = `Bearer ${bearerToken}`;
  }

  if (requireCsrf && !bearerToken) {
    const csrf = await ensureCsrfToken(false);
    if (csrf.token) {
      headers[csrf.headerName] = csrf.token;
    }
  }

  const fetchOpts = {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    credentials: includeCredentials ? "include" : "same-origin"
  };

  let response = null;
  let lastError = null;
  const maxAttempts = retries + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await fetchWithTimeout(`${API_BASE_URL}${path}`, fetchOpts, timeoutMs);
      if (RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts) {
        lastError = new Error(`HTTP ${response.status}`);
        if (typeof onRetry === "function") onRetry(attempt + 1, maxAttempts, lastError);
        const delayMs = Math.min(6000, 1500 * Math.pow(2, attempt - 1));
        await sleep(delayMs);
        continue;
      }
      break;
    } catch (networkErr) {
      lastError = networkErr;
      if (attempt < maxAttempts) {
        if (typeof onRetry === "function") onRetry(attempt + 1, maxAttempts, networkErr);
        const delayMs = Math.min(6000, 1500 * Math.pow(2, attempt - 1));
        await sleep(delayMs);
        continue;
      }
      console.error(`[CivicApi] ${method} ${path} failed after ${maxAttempts} attempt(s):`, networkErr);
      const err = new Error(WAKE_UP_MESSAGE);
      err.status = 0;
      err.cause = networkErr;
      throw err;
    }
  }

  // Retry once on stale CSRF token only for cookie-based requests
  if (response && response.status === 403 && requireCsrf && !bearerToken) {
    cachedCsrfToken = null;
    const csrf = await ensureCsrfToken(true);
    if (csrf.token) {
      headers[csrf.headerName] = csrf.token;
      response = await fetchWithTimeout(
        `${API_BASE_URL}${path}`,
        { ...fetchOpts, headers },
        timeoutMs
      );
    }
  }

  if (response && response.status === 401 && bearerToken) {
    clearAuthToken();
  }

  const payload = await safeParseJson(response);

  if (!response.ok || (payload && payload.success === false)) {
    const message = (payload && payload.message) || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.errors = (payload && payload.errors) || {};
    console.error(`[CivicApi] ${method} ${path} returned HTTP ${response.status}:`, message);
    throw err;
  }

  return payload;
}

window.CivicApi = {
  BASE_URL: API_BASE_URL,
  ensureCsrfToken,
  prewarmBackend,
  cacheGet,
  cacheSet,
  cacheClearAll,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  getAuthHeaders,
  request: apiRequest,
  get: (path, includeCredentials = false, extraOptions = {}) =>
    apiRequest(path, { method: "GET", includeCredentials, ...extraOptions }),
  postJson: (path, data, includeCredentials = false, requireCsrf = false, extraOptions = {}) =>
    apiRequest(path, { method: "POST", body: data, includeCredentials, requireCsrf, ...extraOptions }),
  postForm: (path, formData) =>
    apiRequest(path, { method: "POST", body: formData, isFormData: true }),
  patchJson: (path, data) =>
    apiRequest(path, { method: "PATCH", body: data, includeCredentials: true, requireCsrf: true })
};
