const pad = (n) => String(n).padStart(2, '0');

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatoUSD = (n) => (n === null || n === undefined || Number.isNaN(Number(n)) ? '—' : usd.format(Number(n)));

export const redondear2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// 0.05 -> "5%"
export const formatoPorcentaje = (fraccion) => {
  const valor = Math.round(Number(fraccion || 0) * 10000) / 100;
  return `${valor}%`;
};

// "2026-12-09" o "2026-12-09T10:30:00" -> "09/12/2026"  (sin pasar por Date: evita corrimientos de zona horaria)
export function formatoFecha(valor) {
  if (!valor) return '—';
  const [y, m, d] = String(valor).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
}

export function formatoFechaHora(valor) {
  if (!valor) return '—';
  const f = new Date(valor);
  if (Number.isNaN(f.getTime())) return formatoFecha(valor);
  return `${formatoFecha(valor)} ${pad(f.getHours())}:${pad(f.getMinutes())}`;
}

export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const inicioMesISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
};

// Horas que faltan para una fecha ISO (negativo si ya pasó).
export const horasHasta = (valor) => {
  const f = new Date(valor);
  if (Number.isNaN(f.getTime())) return null;
  return (f.getTime() - Date.now()) / 36e5;
};

export const textoTiempoRestante = (valor) => {
  const h = horasHasta(valor);
  if (h === null) return '—';
  if (h <= 0) return 'Vencida';
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${Math.floor(h)} h`;
  return `${Math.floor(h / 24)} días`;
};

export const iniciales = (nombre = '') =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export const suma = (lista, campo) => (lista ?? []).reduce((acc, x) => acc + Number(x?.[campo] ?? 0), 0);
