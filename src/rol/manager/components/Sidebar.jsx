import Icon from './Icons';
import { iniciales } from '../utils/format';

export const SECCIONES = [
  { id: 'dashboard', label: 'Resumen', icon: 'dashboard' },
  { id: 'catalogo', label: 'Catálogo', icon: 'catalogo' },
  { id: 'precios', label: 'Precios', icon: 'precios' },
  { id: 'compras', label: 'Compras', icon: 'compras' },
  { id: 'inventario', label: 'Inventario', icon: 'inventario' },
  { id: 'ventas', label: 'Ventas y reservas', icon: 'ventas' },
  { id: 'equipo', label: 'Equipo', icon: 'equipo' },
];

export default function Sidebar({ active, onSelect, user, onLogout, open, onClose }) {
  return (
    <>
      {open && <div className="mg-scrim" onClick={onClose} />}
      <aside className={`mg-sidebar ${open ? 'open' : ''}`}>
        <div className="mg-brand">
          <span className="mg-brand-mark">D</span>
          <div>
            <p className="mg-brand-name">Devotion</p>
            <p className="mg-brand-sub">Panel del Manager</p>
          </div>
        </div>

        <nav className="mg-nav" aria-label="Secciones">
          {SECCIONES.map((s) => (
            <button key={s.id} className={`mg-nav-item ${active === s.id ? 'active' : ''}`} onClick={() => { onSelect(s.id); onClose(); }}>
              <Icon name={s.icon} />
              <span>{s.label}</span>
            </button>
          ))}
        </nav>

        <div className="mg-user">
          <span className="mg-avatar">{iniciales(user.nombre_completo)}</span>
          <div className="mg-user-text">
            <p className="mg-user-name">{user.nombre_completo}</p>
            <p className="mg-user-role">{user.nombre_rol}</p>
          </div>
          <button className="mg-logout" onClick={onLogout} title="Cerrar sesión" aria-label="Cerrar sesión"><Icon name="salir" /></button>
        </div>
      </aside>
    </>
  );
}
