import { sinTildes } from '../utils/format';

const TONES = {
  // ítems
  disponible: 'green', reservado: 'amber', 'en transito': 'blue', vendido: 'violet', bloqueado: 'red', baja: 'gray',
  // pedidos
  pendiente: 'amber', 'por llegar': 'blue', recibido: 'violet', completado: 'green', abortado: 'red',
  // reservas, traslados, reclamos
  activa: 'blue', cancelada: 'gray', vencida: 'amber', completada: 'green',
  finalizado: 'green', 'en proceso': 'blue', 'no resuelto': 'red',
  // genéricos
  activo: 'green', inactivo: 'red', alerta: 'red', ok: 'green',
};

export default function Badge({ tone, children }) {
  return <span className={`mg-badge mg-badge-${tone || 'gray'}`}>{children}</span>;
}

export function EstadoBadge({ estado }) {
  if (!estado) return <Badge>—</Badge>;
  return <Badge tone={TONES[sinTildes(estado)] || 'gray'}>{estado}</Badge>;
}

export const ActivoBadge = ({ activo }) => <EstadoBadge estado={activo ? 'Activo' : 'Inactivo'} />;
