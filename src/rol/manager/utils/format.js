export const money = (n, d = 2) =>
  n === null || n === undefined || n === '' ? '—'
    : '$ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export const num = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-US'));

export const fecha = (v) => {
  if (!v) return '—';
  const [y, m, d] = String(v).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

export const fechaHora = (v) => {
  if (!v) return '—';
  const [f, h = ''] = String(v).split('T');
  return `${fecha(f)} ${h.slice(0, 5)}`.trim();
};

// 0.3 -> "30 %"
export const pct = (n) =>
  n === null || n === undefined ? '—'
    : `${(Number(n) * 100).toFixed(2).replace(/\.?0+$/, '')} %`;

export const sinTildes = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const localISO = (d = new Date()) => {
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');

export const sumar = (arr, campo) => arr.reduce((acc, r) => acc + Number(r[campo] || 0), 0);
