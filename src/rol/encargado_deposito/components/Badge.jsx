import { sinTildes } from '../utils/formato';

// Un solo lugar para el color de cada estado del sistema.
const TONOS = {
  // ítems
  disponible: 'verde', reservado: 'ambar', 'en transito': 'azul', vendido: 'gris', bloqueado: 'rojo', baja: 'gris',
  // recepciones / pedidos / traslados
  incompleto: 'ambar', completo: 'verde', 'por llegar': 'azul', recibido: 'ambar', completado: 'verde',
  pendiente: 'ambar', abortado: 'gris', finalizado: 'verde',
  // reclamos
  'en proceso': 'azul', 'no resuelto': 'rojo',
  // tipos de fallo
  danado: 'rojo', faltante: 'ambar',
  // general
  si: 'verde', no: 'gris', alerta: 'rojo', ok: 'verde',
};

export default function Badge({ estado, texto, tono }) {
  const clase = tono || TONOS[sinTildes(estado)] || 'gris';
  return <span className={`ed-badge ed-badge--${clase}`}>{texto ?? estado ?? '-'}</span>;
}
