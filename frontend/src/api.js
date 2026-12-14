const BASE = import.meta.env.VITE_API_URL || "/api";

export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("hms_token");
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running on port 5000.");
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && !path.startsWith("/auth/login")) {
    localStorage.removeItem("hms_token");
    localStorage.removeItem("hms_user");
    window.location.href = "/login";
  }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}
