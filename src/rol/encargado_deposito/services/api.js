// Cliente HTTP único para hablar con el backend (Spring Boot → PostgreSQL).
// Si ya tienes un archivo parecido del login, puedes dejar solo uno.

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

const MENSAJES_POR_ESTADO = {
  401: 'Usuario o contraseña incorrectos.',
  404: 'No se encontró el registro solicitado.',
  503: 'El servidor no pudo conectarse a la base de datos. Inténtalo en unos minutos.',
};

function armarUrl(path, params) {
  const url = new URL(API_URL + path);
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });
  return url.toString();
}

export async function api(path, { method = 'GET', body, params } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(armarUrl(path, params), {
      method,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión o que el backend esté encendido.');
  }

  let datos = null;
  const texto = await respuesta.text();
  if (texto) {
    try { datos = JSON.parse(texto); } catch { datos = null; }
  }

  if (!respuesta.ok) {
    const mensaje = datos?.error || MENSAJES_POR_ESTADO[respuesta.status] || `Error inesperado (${respuesta.status}).`;
    throw new ApiError(mensaje, respuesta.status);
  }
  return datos;
}

export const get = (path, params) => api(path, { params });
export const post = (path, body) => api(path, { method: 'POST', body: body ?? {} });
export const put = (path, body) => api(path, { method: 'PUT', body: body ?? {} });

export const mensajeError = (e) => e?.message || 'Ocurrió un error inesperado.';
