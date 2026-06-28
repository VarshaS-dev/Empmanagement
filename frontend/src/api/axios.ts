/*
 * Central Axios instance.
 *
 * Every API call goes through this so we configure the base URL and auth ONCE.
 * - Request interceptor: attaches the JWT (from localStorage) to every request.
 * - Response interceptor: if the API returns 401, the token is invalid/expired,
 *   so we clear it and bounce the user to the login page.
 */
import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000", // FastAPI backend
});

// Attach the Bearer token to outgoing requests, if we have one.
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

// Handle expired/invalid tokens globally.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      // Avoid redirect loop if we're already on the login page.
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
