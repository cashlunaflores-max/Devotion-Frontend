// Cliente HTTP de las pruebas (ES Modules, igual que el resto del proyecto: package.json -> "type": "module").
// Usa axios, la misma libreria de src/api.js, pero sin import.meta.env (eso solo existe dentro de Vite).
// Solo habla con los endpoints del backend: no toca la base de datos.
import axios from 'axios'
import fs from 'node:fs'

// Lee el .env de la raiz del proyecto (DevotionFrontend/.env). Una variable de entorno real tiene prioridad.
function leerEnv() {
  const env = {}
  try {
    const texto = fs.readFileSync(new URL('../../../.env', import.meta.url), 'utf8')
    for (const linea of texto.split(/\r?\n/)) {
      const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (m && !linea.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  } catch {
    // sin .env: se usa localhost
  }
  return env
}

const ENV = { ...leerEnv(), ...process.env }
export const BASE = (ENV.BASE_URL || ENV.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '')

const http = axios.create({
  baseURL: BASE,
  timeout: 30000,
  headers: { 'ngrok-skip-browser-warning': 'true' },
  validateStatus: () => true, // los 400/401/404 tambien se prueban: no deben lanzar excepcion
})

// Los 84 endpoints del documento Devotion_Endpoints.
const ROUTES = `
GET /api/ping
POST /api/monedas
GET /api/monedas
POST /api/monedas/{id}/tipos-cambio
GET /api/monedas/{id}/tipos-cambio
GET /api/monedas/{id}/tasa-actual
POST /api/auth/login
POST /api/roles
GET /api/roles
POST /api/sedes
GET /api/sedes
POST /api/usuarios
GET /api/usuarios
GET /api/usuarios/{id}
PUT /api/usuarios/{id}
DELETE /api/usuarios/{id}
PUT /api/usuarios/{id}/credenciales
POST /api/categorias
GET /api/categorias
POST /api/marcas
GET /api/marcas
POST /api/productos
GET /api/productos
GET /api/productos/existe
GET /api/productos/id-por-nombre
GET /api/productos/{id}
POST /api/proveedores
GET /api/proveedores
POST /api/agentes
GET /api/agentes
POST /api/compras
GET /api/compras
GET /api/compras/{id}
GET /api/compras/{id}/detalles
POST /api/compras/{id}/detalles
PUT /api/compras/detalles/{id}/datos-fisicos
POST /api/compras/{id}/aprobar
POST /api/compras/{id}/abortar
GET /api/compras/{id}/tiene-detalles
POST /api/compras/{id}/cerrar-o-limpiar
POST /api/recepciones/almacen
POST /api/recepciones/{id}/almacen/productos
POST /api/recepciones/tienda
POST /api/recepciones/{id}/tienda/productos
GET /api/recepciones
GET /api/recepciones/{id}
GET /api/recepciones/{id}/detalles
POST /api/traslados
GET /api/traslados
GET /api/traslados/{id}
GET /api/traslados/{id}/items
POST /api/traslados/{id}/costos
GET /api/traslados/{id}/costos
GET /api/estados-item
POST /api/items
GET /api/items
GET /api/items/{id}
GET /api/stock
PUT /api/stock/minimo
GET /api/precios
PUT /api/precios/{id}/venta
POST /api/clientes
GET /api/clientes
GET /api/clientes/{id}
GET /api/clientes/{id}/descuento
GET /api/clientes/{id}/socio-preferencial
POST /api/reservas
GET /api/reservas
POST /api/reservas/vencer
GET /api/reservas/{id}
GET /api/reservas/{id}/items
POST /api/reservas/{id}/cerrar
POST /api/ventas
GET /api/ventas
GET /api/ventas/precio
POST /api/ventas/subtotal
GET /api/ventas/{id}
GET /api/ventas/{id}/detalles
POST /api/reclamos
GET /api/reclamos
GET /api/reclamos/{id}
GET /api/reclamos/{id}/historial
PUT /api/reclamos/{id}/detalle
POST /api/reclamos/{id}/estado
`
  .trim()
  .split('\n')
  .map((r) => {
    const [method, ruta] = r.split(' ')
    return {
      key: r,
      method,
      re: new RegExp('^' + ruta.replace(/\{[^}]+\}/g, '[^/]+') + '$'),
      vars: (ruta.match(/\{/g) || []).length,
    }
  })
  .sort((a, b) => a.vars - b.vars) // las rutas fijas (/existe) ganan a las variables (/{id})

const usados = new Set()

async function llamar(method, ruta, body) {
  const r = ROUTES.find((x) => x.method === method && x.re.test(ruta.split('?')[0]))
  if (r) usados.add(r.key)
  try {
    const res = await http.request({ method, url: ruta, data: body })
    return { status: res.status, body: res.data }
  } catch (e) {
    throw new Error(`No se pudo conectar con ${BASE} (${e.code || e.message}). Revisa BASE_URL en .env y que el backend este corriendo.`)
  }
}

const qs = (obj) => {
  const p = Object.entries(obj || {}).filter(([, v]) => v !== undefined && v !== null)
  return p.length ? '?' + new URLSearchParams(p.map(([k, v]) => [k, String(v)])).toString() : ''
}

const api = {
  BASE,
  get: (ruta, query) => llamar('GET', ruta + qs(query)),
  post: (ruta, body = {}) => llamar('POST', ruta, body),
  put: (ruta, body = {}) => llamar('PUT', ruta, body),
  del: (ruta) => llamar('DELETE', ruta),
  raw: llamar,
  // Envia texto tal cual (para probar un JSON roto).
  async textoCrudo(ruta, texto) {
    const res = await http.post(ruta, texto, { headers: { 'Content-Type': 'application/json' } })
    return { status: res.status, body: res.data }
  },
  faltantes: () => ROUTES.filter((r) => !usados.has(r.key)).map((r) => r.key),
  total: ROUTES.length,
}

export default api
