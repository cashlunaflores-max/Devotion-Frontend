import { iniciales } from '../utils/formato';

export default function Sidebar({ secciones, seccion, onSeccion, usuario, onSalir }) {
  return (
    <aside className="ed-sidebar">
      <div className="ed-brand">
        <span className="ed-brand__logo">⚡</span>
        <div>
          <strong>Devotion</strong>
          <small>Almacén</small>
        </div>
      </div>

      <nav className="ed-nav" aria-label="Secciones del almacén">
        {secciones.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`ed-nav__item ${seccion === s.id ? 'is-activo' : ''}`}
            onClick={() => onSeccion(s.id)}
            aria-current={seccion === s.id ? 'page' : undefined}
          >
            <span className="ed-nav__icono" aria-hidden="true">{s.icono}</span>
            <span className="ed-nav__texto">{s.titulo}</span>
          </button>
        ))}
      </nav>

      <div className="ed-user">
        <span className="ed-user__avatar">{iniciales(usuario.nombre_completo)}</span>
        <div className="ed-user__datos">
          <strong>{usuario.nombre_completo}</strong>
          <small>{usuario.nombre_rol}</small>
        </div>
        <button type="button" className="ed-user__salir" onClick={onSalir} title="Cerrar sesión">🚪 <span>Salir</span></button>
      </div>
    </aside>
  );
}
