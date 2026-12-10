import { normalizar } from '../../../utils/texto';

// Color según el estado (ítems, reservas, recepciones, traslados, clientes).
const TONOS = {
  disponible: 'verde',
  reservado: 'ambar',
  'en transito': 'azul',
  vendido: 'violeta',
  bloqueado: 'rojo',
  baja: 'gris',
  activa: 'verde',
  activo: 'verde',
  cancelada: 'gris',
  vencida: 'rojo',
  inactivo: 'rojo',
  completada: 'azul',
  incompleto: 'ambar',
  completo: 'verde',
  finalizado: 'verde',
};

export default function Badge({ texto, tono }) {
  const color = tono ?? TONOS[normalizar(texto)] ?? 'gris';
  return <span className={`vt-badge vt-badge--${color}`}>{texto}</span>;
}
