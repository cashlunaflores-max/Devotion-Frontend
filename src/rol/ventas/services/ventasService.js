// Todas las llamadas del rol Vendedor. Cada función = un endpoint del documento de endpoints.
// El último parámetro `signal` (opcional) permite cancelar la petición.
import { api } from '../../../utils/api';

/* ---------- Ítems, stock y precios ---------- */
export const listarItems = (params, signal) => api.get('/api/items', params, signal);
export const obtenerItem = (idItem, signal) =>
  api.get(`/api/items/${encodeURIComponent(idItem)}`, undefined, signal);
export const listarStock = (params, signal) => api.get('/api/stock', params, signal);
export const listarPrecios = (params, signal) => api.get('/api/precios', params, signal);

/* ---------- Clientes ---------- */
export const buscarClientePorDocumento = (nitCi, signal) =>
  api.get('/api/clientes', { nit_ci: nitCi }, signal);
export const listarClientes = (params, signal) => api.get('/api/clientes', params, signal);
export const crearCliente = (cuerpo) => api.post('/api/clientes', cuerpo);
export const obtenerDescuento = (idCliente, params, signal) =>
  api.get(`/api/clientes/${idCliente}/descuento`, params, signal);

/* ---------- Ventas ---------- */
export const obtenerPrecio = (params, signal) => api.get('/api/ventas/precio', params, signal);
export const calcularSubtotal = (cuerpo) => api.post('/api/ventas/subtotal', cuerpo);
export const registrarVenta = (cuerpo) => api.post('/api/ventas', cuerpo);
export const listarVentas = (params, signal) => api.get('/api/ventas', params, signal);
export const obtenerVenta = (idVenta, signal) => api.get(`/api/ventas/${idVenta}`, undefined, signal);
export const detallesVenta = (idVenta, signal) =>
  api.get(`/api/ventas/${idVenta}/detalles`, undefined, signal);

/* ---------- Reservas ---------- */
export const listarReservas = (params, signal) => api.get('/api/reservas', params, signal);
export const crearReserva = (cuerpo) => api.post('/api/reservas', cuerpo);
export const itemsReserva = (idReserva, signal) =>
  api.get(`/api/reservas/${idReserva}/items`, undefined, signal);
export const cerrarReserva = (idReserva, estadoFinal) =>
  api.post(`/api/reservas/${idReserva}/cerrar`, { estado_final: estadoFinal });

/* ---------- Traslados y recepción en tienda ---------- */
export const listarTraslados = (params, signal) => api.get('/api/traslados', params, signal);
export const itemsTraslado = (idMovimiento, signal) =>
  api.get(`/api/traslados/${idMovimiento}/items`, undefined, signal);
export const iniciarRecepcionTienda = (cuerpo) => api.post('/api/recepciones/tienda', cuerpo);
export const registrarProductoTienda = (idRecepcion, cuerpo) =>
  api.post(`/api/recepciones/${idRecepcion}/tienda/productos`, cuerpo);
export const detallesRecepcion = (idRecepcion, signal) =>
  api.get(`/api/recepciones/${idRecepcion}/detalles`, undefined, signal);
