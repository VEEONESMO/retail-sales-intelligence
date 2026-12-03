const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export function getToken() {
  return localStorage.getItem("retail_token");
}

export function setAuthSession(token, user) {
  localStorage.setItem("retail_token", token);
  localStorage.setItem("retail_user", JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem("retail_token");
  localStorage.removeItem("retail_user");
}

export function getStoredUser() {
  const raw = localStorage.getItem("retail_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function apiRequest(endpoint, { method = "GET", body = null, auth = true } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}