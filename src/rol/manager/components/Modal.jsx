import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';

// variant="modal" (centrado) o "drawer" (panel lateral derecho)
export default function Modal({ title, subtitle, onClose, variant = 'modal', width, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={`mg-overlay mg-overlay-${variant}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`mg-dialog mg-${variant}`} style={variant === 'drawer' ? { width: width || 560, maxWidth: '100%' } : width ? { maxWidth: width } : undefined} role="dialog" aria-modal="true" aria-label={title}>
        <header className="mg-dialog-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="mg-btn-icon" onClick={onClose} aria-label="Cerrar"><Icon name="cerrar" /></button>
        </header>
        <div className="mg-dialog-body">{children}</div>
        {footer && <footer className="mg-dialog-foot">{footer}</footer>}
      </section>
    </div>
  );
}

// Formulario dentro de un modal: botón con spinner, error clásico en rojo y validación lanzando Error.
export function FormModal({ title, subtitle, onClose, onSubmit, submitLabel = 'Guardar', danger = false, variant = 'modal', width = 480, children }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const handle = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      await onSubmit();
    } catch (err) {
      if (alive.current) setError(err.message || 'No se pudo completar la operación.');
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  return (
    <Modal title={title} subtitle={subtitle} onClose={saving ? () => {} : onClose} variant={variant} width={width}>
      <form className="mg-form" onSubmit={handle} noValidate>
        {children}
        {error && <div className="mg-error" role="alert"><Icon name="alerta" size={16} /><span>{error}</span></div>}
        <div className="mg-form-actions">
          <button type="button" className="mg-btn mg-btn-ghost" onClick={onClose} disabled={saving}>Cancelar</button>
          <button type="submit" className={`mg-btn ${danger ? 'mg-btn-danger' : 'mg-btn-primary'}`} disabled={saving}>
            {saving ? (<><span className="mg-spinner mg-spinner-sm" />Guardando...</>) : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
