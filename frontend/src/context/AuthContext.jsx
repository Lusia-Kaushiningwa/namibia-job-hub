import { createContext, useContext, useEffect, useState } from "react";
import api from "../api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const IDLE_MS = 15 * 60 * 1000; // log out after 15 minutes without activity

// Older versions stored the token permanently. Remove it so nobody stays signed in.
localStorage.removeItem("token");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!sessionStorage.getItem("token"));
  const [notice, setNotice] = useState("");

  const clearSession = () => {
    sessionStorage.removeItem("token");
    setUser(null);
    window.google?.accounts?.id?.disableAutoSelect?.(); // stop Google from auto-selecting the last account
  };

  // Restore the session only within the same tab (e.g. after a page refresh).
  useEffect(() => {
    if (!sessionStorage.getItem("token")) return;
    api.get("/auth/me")
      .then((r) => setUser(r.data.user))
      .catch(() => sessionStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  // Idle timeout for shared computers.
  useEffect(() => {
    if (!user) return;
    let timer;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        clearSession();
        setNotice("You were logged out after 15 minutes of inactivity.");
      }, IDLE_MS);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [user]);

  const authenticate = async (path, body) => {
    const { data } = await api.post(path, body);
    sessionStorage.setItem("token", data.token);
    setNotice("");
    setUser(data.user);
    return data.user;
  };

  const value = {
    user,
    loading,
    notice,
    login: (email, password) => authenticate("/auth/login", { email, password }),
    register: (body) => authenticate("/auth/register", body),
    loginWithGoogle: (credential, role) => authenticate("/auth/google", { credential, role }),
    logout: () => { setNotice(""); clearSession(); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
