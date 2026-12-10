// Estados "clásicos" de una pantalla: cargando, vacío y error.
export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="ed-estado" role="status">
      <span className="ed-spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function Vacio({ icono = '📭', titulo, texto, accion }) {
  return (
    <div className="ed-estado ed-estado--vacio">
      <span className="ed-estado__icono" aria-hidden="true">{icono}</span>
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
      {accion}
    </div>
  );
}

// Recuadro rojo suave (errores 400 del backend, validaciones, etc.)
export function ErrorBox({ mensaje }) {
  if (!mensaje) return null;
  return <div className="ed-error" role="alert">⚠️ {mensaje}</div>;
}

export function AvisoBox({ children, tono = 'ambar' }) {
  return <div className={`ed-aviso ed-aviso--${tono}`}>{children}</div>;
}

export function ErrorCarga({ mensaje, onReintentar }) {
  if (!mensaje) return null;
  return (
    <div className="ed-error ed-error--carga" role="alert">
      <span>⚠️ {mensaje}</span>
      {onReintentar && <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={onReintentar}>Reintentar</button>}
    </div>
  );
}
