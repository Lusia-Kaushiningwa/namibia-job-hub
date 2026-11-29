import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "../lib/api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  // Restore the session when the page loads.
  useEffect(() => {
    if (!getToken()) return;
    api
      .get("/auth/me")
      .then((r) => setUser(r.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  // Server says our token is no longer valid.
  useEffect(() => {
    window.addEventListener("njh-unauthorized", logout);
    return () => window.removeEventListener("njh-unauthorized", logout);
  }, [logout]);

  const authenticate = async (path, body) => {
    const r = await api.post(path, body);
    setToken(r.token);
    setUser(r.user);
    return r.user;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "admin",
      login: (email, password) => authenticate("/auth/login", { email, password }),
      register: (name, email, password) => authenticate("/auth/register", { name, email, password }),
      logout,
    }),
    [user, loading, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
