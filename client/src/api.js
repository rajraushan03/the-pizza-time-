import axios from "axios";

const rawBaseUrl =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: rawBaseUrl.replace(/\/+$/, ""),
  timeout: 15000,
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