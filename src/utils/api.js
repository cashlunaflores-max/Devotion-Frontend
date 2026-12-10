// Cliente HTTP único para todo el frontend.
// - Agrega la cabecera de ngrok en cada petición.
// - Convierte cualquier fallo en un ApiError con un mensaje listo para mostrar al usuario.
import { API_URL as BASE_URL } from '../config/env';

export class ApiError extends Error {
  constructor(mensaje, status = 0, datos = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status; // 0 = no hubo respuesta (red caída, backend apagado)
    this.datos = datos;
  }
}

const MENSAJE_POR_STATUS = {
  401: 'Usuario o contraseña incorrectos.',
  404: 'No se encontró el registro solicitado.',
  503: 'El servidor no pudo conectarse a la base de datos. Intenta de nuevo en unos minutos.',
};

function armarUrl(ruta, params) {
  const qs = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([clave, valor]) => {
    if (valor === undefined || valor === null || valor === '') return;
    qs.append(clave, String(valor));
  });
  const texto = qs.toString();
  return `${BASE_URL}${ruta}${texto ? `?${texto}` : ''}`;
}

async function pedir(metodo, ruta, { params, body, signal } = {}) {
  const headers = { 'ngrok-skip-browser-warning': 'true' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let respuesta;
  try {
    respuesta = await fetch(armarUrl(ruta, params), {
      method: metodo,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new ApiError(
      'No se pudo conectar con el servidor. Revisa tu conexión o que el backend esté encendido.',
      0,
    );
  }

  let datos = null;
  const texto = await respuesta.text();
  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    throw new ApiError(
      datos?.error || MENSAJE_POR_STATUS[respuesta.status] || `Error inesperado (${respuesta.status}).`,
      respuesta.status,
      datos,
    );
  }
  return datos;
}

export const api = {
  get: (ruta, params, signal) => pedir('GET', ruta, { params, signal }),
  post: (ruta, body = {}) => pedir('POST', ruta, { body }),
  put: (ruta, body = {}) => pedir('PUT', ruta, { body }),
  delete: (ruta) => pedir('DELETE', ruta),
};

export const mensajeDeError = (e) => e?.message || 'Ocurrió un error inesperado.';
export const esAbort = (e) => e?.name === 'AbortError';
