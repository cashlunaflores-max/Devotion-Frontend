// Cliente HTTP del módulo Manager.
// La URL sale de .env (VITE_API_URL) a traves de src/config/env.js
import { API_URL } from '../../../config/env';
export { API_URL };

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function buildUrl(path, params) {
  const url = new URL(API_URL + path);
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '' || v === false) return;
    url.searchParams.set(k, String(v));
  });
  return url.toString();
}

export async function request(path, { method = 'GET', params, body } = {}) {
  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0);
  }

  let data = null;
  try { data = await res.json(); } catch { /* respuesta sin cuerpo */ }

  if (!res.ok) {
    const fallback = {
      401: 'Credenciales incorrectas.',
      404: 'No se encontró el registro solicitado.',
      503: 'El servidor no pudo conectarse a la base de datos.',
    }[res.status] || `Error inesperado (${res.status}).`;
    throw new ApiError(data?.error || fallback, res.status);
  }
  return data;
}

export const get = (path, params) => request(path, { params });
export const post = (path, body) => request(path, { method: 'POST', body: body ?? {} });
export const put = (path, body) => request(path, { method: 'PUT', body: body ?? {} });
export const del = (path) => request(path, { method: 'DELETE' });
