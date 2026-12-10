const OPCIONES = [15, 25, 50, 100];

function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, actual - 1, actual, actual + 1]);
  if (actual <= 3) [2, 3, 4].forEach((n) => set.add(n));
  if (actual >= total - 2) [total - 1, total - 2, total - 3].forEach((n) => set.add(n));
  const orden = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const salida = [];
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) salida.push('…');
    salida.push(n);
  });
  return salida;
}

// `p` es lo que devuelve usePaginacion().
export default function Pagination({ p, etiqueta = 'registros' }) {
  const desde = p.total === 0 ? 0 : (p.pagina - 1) * p.porPagina + 1;
  const hasta = Math.min(p.pagina * p.porPagina, p.total);

  return (
    <div className="vt-paginacion">
      <span className="vt-paginacion__texto">
        {p.total === 0 ? `Sin ${etiqueta}` : `Mostrando ${desde} al ${hasta} de ${p.total} ${etiqueta}`}
      </span>

      <label className="vt-paginacion__selector">
        Por página
        <select className="vt-select vt-select--sm" value={p.porPagina} onChange={(e) => p.cambiarPorPagina(Number(e.target.value))}>
          {OPCIONES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <div className="vt-paginacion__controles">
        <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" disabled={p.pagina <= 1} onClick={() => p.setPagina(p.pagina - 1)}>
          ‹ Anterior
        </button>
        {paginasVisibles(p.pagina, p.totalPaginas).map((n, i) =>
          n === '…' ? (
            <span key={`e${i}`} className="vt-paginacion__puntos">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              className={`vt-pagina ${n === p.pagina ? 'vt-pagina--activa' : ''}`}
              onClick={() => p.setPagina(n)}
              aria-current={n === p.pagina ? 'page' : undefined}
            >
              {n}
            </button>
          ),
        )}
        <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" disabled={p.pagina >= p.totalPaginas} onClick={() => p.setPagina(p.pagina + 1)}>
          Siguiente ›
        </button>
      </div>
    </div>
  );
}
