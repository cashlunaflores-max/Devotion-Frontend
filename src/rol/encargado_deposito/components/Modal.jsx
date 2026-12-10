import { useEffect } from 'react';

// Modal centrado pequeño (confirmaciones).
export default function Modal({ titulo, onCerrar, children, pie }) {
  useEffect(() => {
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <div className="ed-overlay ed-overlay--centro" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="ed-modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <h2>{titulo}</h2>
        <div className="ed-modal__cuerpo">{children}</div>
        {pie && <div className="ed-modal__pie">{pie}</div>}
      </div>
    </div>
  );
}
