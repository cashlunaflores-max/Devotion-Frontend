export const sinTildes = (t = '') =>
  String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const fechaCorta = (v) => {
  if (!v) return '-';
  const [a, m, d] = String(v).slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : String(v);
};

export const fechaHora = (v) => {
  if (!v) return '-';
  const [f, h = ''] = String(v).split('T');
  return `${fechaCorta(f)} ${h.slice(0, 5)}`.trim();
};

export const usd = (n) =>
  n === null || n === undefined || n === ''
    ? '-'
    : `$ ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const num = (n) => (n === null || n === undefined ? '-' : Number(n).toLocaleString('es-BO'));

export const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
