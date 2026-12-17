import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

// The login token lives in sessionStorage: it is wiped when the tab or browser is closed,
// so the next person on a shared computer is never signed in as the previous user.
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the session has expired, clear it and send the user to the login page.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && sessionStorage.getItem("token")) {
      sessionStorage.removeItem("token");
      window.location.assign("/auth");
    }
    return Promise.reject(err);
  }
);

// Turn any failed request into a readable message.
export const errorText = (err) => err?.response?.data?.error || "Something went wrong. Please try again.";

export default api;
