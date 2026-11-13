const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const TOKEN_KEY = "vitalsync_token";

// Reads the "exp" claim from the JWT payload (client-side expiry check only;
// the server is always the real authority and re-verifies the signature).
export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(base64));
    return !exp || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem(TOKEN_KEY);
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. If it was idle, wait ~50 seconds and retry (cold start).");
  }

  const data = await res.json().catch(() => ({}));

  // Server rejected our token (missing / invalid / expired) -> clear it and force /login
  if (res.status === 401 && auth) {
    localStorage.removeItem(TOKEN_KEY);
    if (window.location.pathname !== "/login") window.location.assign("/login");
  }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}
