import Icon from './Icons';

export function Spinner({ label = 'Cargando...' }) {
  return <div className="mg-state"><span className="mg-spinner" /><span>{label}</span></div>;
}

export function Empty({ title = 'Sin resultados', text }) {
  return (
    <div className="mg-state mg-empty">
      <strong>{title}</strong>
      {text && <span>{text}</span>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="mg-error mg-error-block" role="alert">
      <Icon name="alerta" size={18} />
      <span>{message}</span>
      {onRetry && <button className="mg-btn mg-btn-ghost mg-btn-sm" onClick={onRetry}>Reintentar</button>}
    </div>
  );
}
