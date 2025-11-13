import axios from "axios";

import { useAuthStore } from "../store/authStore";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15_000,
});

httpClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Future enhancement: dispatch logout, redirect to login, etc.
    }
    return Promise.reject(error);
  },
);


