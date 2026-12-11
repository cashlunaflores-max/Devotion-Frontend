import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
})

export function mensajeError(err) {
  if (err?.response?.data?.error) {
    return err.response.data.error
  }
  if (err?.response?.status === 503) {
    return 'El backend no pudo conectarse a PostgreSQL.'
  }
  if (err?.message === 'Network Error') {
    return 'No se pudo conectar con el servidor. Verifica que Spring Boot / ngrok estén activos.'
  }
  return err?.message || 'Ocurrió un error inesperado'
}

export default api