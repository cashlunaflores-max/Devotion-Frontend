import Icon from './Icons';

export default function Topbar({ title, user, onMenu }) {
  const hoy = new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <header className="mg-topbar">
      <button className="mg-btn-icon mg-menu-btn" onClick={onMenu} aria-label="Abrir menú"><Icon name="menu" /></button>
      <div className="mg-topbar-title">
        <span>Módulo de gestión</span>
        <strong>{title}</strong>
      </div>
      <div className="mg-topbar-right">
        <span className="mg-chip">{hoy}</span>
        <span className="mg-topbar-user">Hola, {user.nombre}</span>
      </div>
    </header>
  );
}
