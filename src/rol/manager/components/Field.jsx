import Icon from './Icons';

export function Field({ label, required, hint, children, className = '' }) {
  return (
    <label className={`mg-field ${className}`}>
      <span className="mg-label">{label}{required && <span className="mg-req"> *</span>}</span>
      {children}
      {hint && <span className="mg-hint">{hint}</span>}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Buscar...' }) {
  return (
    <div className="mg-search">
      <Icon name="buscar" size={18} />
      <input className="mg-input" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

// Valida números en formularios: devuelve el número o lanza Error con el mensaje.
export function numero(valor, nombre, { min = 0, entero = false, minExclusivo = false } = {}) {
  const n = Number(valor);
  if (valor === '' || valor === null || Number.isNaN(n)) throw new Error(`Ingresa un valor válido para "${nombre}".`);
  if (entero && !Number.isInteger(n)) throw new Error(`"${nombre}" debe ser un número entero.`);
  if (minExclusivo ? n <= min : n < min) throw new Error(`"${nombre}" debe ser ${minExclusivo ? 'mayor a' : 'mayor o igual a'} ${min}.`);
  return n;
}

export function requerido(valor, nombre) {
  if (valor === undefined || valor === null || String(valor).trim() === '') throw new Error(`El campo "${nombre}" es obligatorio.`);
  return String(valor).trim();
}
