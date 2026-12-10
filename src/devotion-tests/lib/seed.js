// Carga los 6 estados de item si la base esta vacia (el backend no tiene endpoint para eso).
// Necesita el paquete "pg" y las variables DB_* (ver .env.example).
const ESTADOS = ['Disponible', 'Reservado', 'En Tránsito', 'Vendido', 'Bloqueado', 'Baja'];

module.exports = async function cargarEstadosItem() {
  let Client;
  try { ({ Client } = require('pg')); } catch (_) { throw new Error('Falta el paquete "pg": ejecuta "npm install".'); }
  const c = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'devotion_v7',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  });
  await c.connect();
  try {
    const { rows } = await c.query('select count(*)::int as n from estado_item');
    if (rows[0].n === 0) {
      await c.query('insert into estado_item (nombre_estado) values ' + ESTADOS.map((_, i) => `($${i + 1})`).join(','), ESTADOS);
    }
  } finally { await c.end(); }
};
