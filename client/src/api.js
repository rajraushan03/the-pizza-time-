import axios from "axios";

const envUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

const baseURL = envUrl
  ? envUrl.endsWith("/api")
    ? envUrl
    : `${envUrl}/api`
  : "/api";

const api = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("tpt_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem("tpt_token");
    }
    return Promise.reject(error);
  }
);

export default api;
