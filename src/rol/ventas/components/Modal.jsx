import { useEffect } from 'react';

function useCerrarConEsc(abierto, onCerrar) {
  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e) => {
      if (e.key === 'Escape') onCerrar?.();
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto, onCerrar]);
}

// Modal centrado (confirmaciones y formularios cortos).
export function Modal({ abierto, titulo, onCerrar, children, pie, ancho = 480 }) {
  useCerrarConEsc(abierto, onCerrar);
  if (!abierto) return null;
  return (
    <div className="vt-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCerrar?.()}>
      <div className="vt-modal" style={{ maxWidth: ancho }} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="vt-panel__head">
          <h3>{titulo}</h3>
          <button type="button" className="vt-cerrar" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </header>
        <div className="vt-panel__body">{children}</div>
        {pie && <footer className="vt-panel__foot">{pie}</footer>}
      </div>
    </div>
  );
}

// Panel lateral derecho (detalles y formularios largos).
export function SlideOver({ abierto, titulo, subtitulo, onCerrar, children, pie, ancho = 520 }) {
  useCerrarConEsc(abierto, onCerrar);
  if (!abierto) return null;
  return (
    <div className="vt-overlay vt-overlay--derecha" onMouseDown={(e) => e.target === e.currentTarget && onCerrar?.()}>
      <aside className="vt-slide" style={{ maxWidth: ancho }} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="vt-panel__head">
          <div>
            <h3>{titulo}</h3>
            {subtitulo && <p className="vt-panel__sub">{subtitulo}</p>}
          </div>
          <button type="button" className="vt-cerrar" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </header>
        <div className="vt-panel__body">{children}</div>
        {pie && <footer className="vt-panel__foot">{pie}</footer>}
      </aside>
    </div>
  );
}
