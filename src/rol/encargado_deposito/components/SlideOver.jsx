import { useEffect } from 'react';

// Panel lateral derecho (detalles y formularios largos). ancho: 'md' | 'lg'
export default function SlideOver({ titulo, subtitulo, onCerrar, ancho = 'md', children, pie }) {
  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="ed-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <aside className={`ed-slide ed-slide--${ancho}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="ed-slide__cab">
          <div>
            <h2>{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
          <button type="button" className="ed-cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        </header>
        <div className="ed-slide__cuerpo">{children}</div>
        {pie && <footer className="ed-slide__pie">{pie}</footer>}
      </aside>
    </div>
  );
}
