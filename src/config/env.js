// URL del backend: UN solo lugar para los tres roles (se toma de .env -> VITE_API_URL).
export const API_URL = (import.meta.env?.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
