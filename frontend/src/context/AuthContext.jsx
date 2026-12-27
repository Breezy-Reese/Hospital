import { createContext, useContext, useState } from "react";
import { api } from "../api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export const STAFF_ROLES = ["admin", "doctor", "nurse", "receptionist", "pharmacist"];
export const homePath = (u) => (u?.role === "patient" ? "/portal" : "/dashboard");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hms_user"));
    } catch {
      return null;
    }
  });

  function store(data) {
    localStorage.setItem("hms_token", data.token);
    localStorage.setItem("hms_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  async function login(email, password) {
    return store(await api("/auth/login", { method: "POST", body: { email, password } }));
  }

  async function signup(payload) {
    return store(await api("/auth/register-patient", { method: "POST", body: payload }));
  }

  // Keep the signed-in user's details in sync after they edit their own account
  function updateUser(changes) {
    setUser((u) => {
      const next = { ...u, ...changes };
      localStorage.setItem("hms_user", JSON.stringify(next));
      return next;
    });
  }

  function logout() {
    localStorage.removeItem("hms_token");
    localStorage.removeItem("hms_user");
    setUser(null);
  }

  return <Ctx.Provider value={{ user, login, signup, logout, updateUser }}>{children}</Ctx.Provider>;
}
