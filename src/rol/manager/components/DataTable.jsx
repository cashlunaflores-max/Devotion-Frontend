import { useEffect, useMemo, useState } from 'react';
import { ErrorBox, Empty } from './States';

const SIZES = [15, 25, 50, 100];

function pageList(current, total) {
  const set = new Set([1, total, current - 1, current, current + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('…' + n);
    out.push(n);
  });
  return out;
}

export default function DataTable({
  columns, rows, loading, error, onRetry, onRowClick,
  rowKey, emptyTitle = 'Sin resultados', emptyText = 'No hay registros para mostrar.', label = 'registros',
}) {
  const [size, setSize] = useState(15);
  const [page, setPage] = useState(1);
  const data = rows || [];

  useEffect(() => { setPage(1); }, [data.length, size]);

  const pages = Math.max(1, Math.ceil(data.length / size));
  const current = Math.min(page, pages);
  const slice = useMemo(() => data.slice((current - 1) * size, current * size), [data, current, size]);
  const from = data.length ? (current - 1) * size + 1 : 0;
  const to = Math.min(current * size, data.length);

  if (error) return <div className="mg-card"><ErrorBox message={error} onRetry={onRetry} /></div>;

  return (
    <div className="mg-card mg-table-card">
      <div className="mg-table-wrap">
        <table className="mg-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.align ? `mg-${c.align}` : ''} style={c.width ? { width: c.width } : undefined}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 6 }).map((_, i) => (
              <tr key={`s${i}`} className="mg-skel-row">
                {columns.map((c) => <td key={c.key}><span className="mg-skel" /></td>)}
              </tr>
            ))}
            {!loading && slice.map((r, i) => (
              <tr
                key={rowKey ? r[rowKey] : i}
                className={onRowClick ? 'mg-row-click' : ''}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.align ? `mg-${c.align}` : ''}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && data.length === 0 && <Empty title={emptyTitle} text={emptyText} />}
      </div>

      {!loading && data.length > 0 && (
        <div className="mg-pager">
          <span className="mg-pager-info">Mostrando {from} al {to} de {data.length} {label}</span>
          <label className="mg-pager-size">
            Por página
            <select className="mg-input mg-input-sm" value={size} onChange={(e) => setSize(Number(e.target.value))}>
              {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <nav className="mg-pager-nav" aria-label="Paginación">
            <button className="mg-page-btn" disabled={current === 1} onClick={() => setPage(current - 1)}>‹ Anterior</button>
            {pageList(current, pages).map((p) =>
              typeof p === 'string'
                ? <span key={p} className="mg-page-gap">…</span>
                : <button key={p} className={`mg-page-btn ${p === current ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            )}
            <button className="mg-page-btn" disabled={current === pages} onClick={() => setPage(current + 1)}>Siguiente ›</button>
          </nav>
        </div>
      )}
    </div>
  );
}
