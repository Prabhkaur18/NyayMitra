const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export const getToken = () => localStorage.getItem("nm_token");
export const setToken = (t) => (t ? localStorage.setItem("nm_token", t) : localStorage.removeItem("nm_token"));

export async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let detail = "Something went wrong. Please try again.";
    try {
      const d = await res.json();
      detail = typeof d.detail === "string" ? d.detail : d.detail?.[0]?.msg || detail;
    } catch {
      /* keep default message */
    }
    const err = new Error(detail);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export function wsUrl(path) {
  const base = BASE || window.location.origin;
  return base.replace(/^http/, "ws") + path;
}

export const apiBase = BASE;
