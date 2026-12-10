export function Spinner({ texto = 'Cargando…' }) {
  return (
    <div className="vt-cargando" role="status">
      <span className="vt-spinner" aria-hidden="true" />
      {texto}
    </div>
  );
}

export default function EmptyState({ icono = '📭', titulo, texto, accion }) {
  return (
    <div className="vt-empty">
      <div className="vt-empty__icono" aria-hidden="true">
        {icono}
      </div>
      <h4>{titulo}</h4>
      {texto && <p>{texto}</p>}
      {accion}
    </div>
  );
}

// Error de carga con botón para reintentar.
export function ErrorCarga({ mensaje, onReintentar }) {
  return (
    <div className="vt-alert vt-alert--error" role="alert">
      <span>{mensaje}</span>
      {onReintentar && (
        <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
