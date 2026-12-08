import axios from 'axios'

// Cliente único para hablar con el backend. La URL sale de .env (VITE_API_URL)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    // Evita la página de advertencia de ngrok (plan gratis)
    'ngrok-skip-browser-warning': 'true',
  },
})

// Cuando agregues login con JWT, el token se enviará automáticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Devuelve el mensaje de error que mandó Java/PostgreSQL ({"error": "..."})
export const mensajeError = (e) =>
  e?.response?.data?.error || e?.message || 'Ocurrió un error inesperado'

export default api
