import { iniciales } from '../utils/format';

export default function Sidebar({ vistas, actual, onCambiar, usuario, onSalir, abierto, onCerrar }) {
  return (
    <>
      {abierto && <div className="vt-backdrop" onClick={onCerrar} />}
      <aside className={`vt-sidebar ${abierto ? 'vt-sidebar--abierto' : ''}`}>
        <div className="vt-brand">
          <span className="vt-brand__logo" aria-hidden="true">
            ⚡
          </span>
          <div>
            <strong>Devotion</strong>
            <small>Punto de venta</small>
          </div>
        </div>

        <nav className="vt-nav" aria-label="Menú del vendedor">
          {vistas.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`vt-nav__item ${v.destacado ? 'vt-nav__item--cta' : ''} ${actual === v.id ? 'vt-nav__item--activo' : ''}`}
              onClick={() => onCambiar(v.id)}
              aria-current={actual === v.id ? 'page' : undefined}
            >
              <span className="vt-nav__icono" aria-hidden="true">
                {v.icono}
              </span>
              {v.etiqueta}
            </button>
          ))}
        </nav>

        <div className="vt-user">
          <div className="vt-user__fila">
            <span className="vt-avatar" aria-hidden="true">
              {iniciales(usuario.nombre_completo)}
            </span>
            <div className="vt-user__datos">
              <strong>{usuario.nombre_completo}</strong>
              <small>
                {usuario.nombre_rol}
                {usuario.nombre_sede ? ` · ${usuario.nombre_sede}` : ''}
              </small>
            </div>
          </div>
          <button type="button" className="vt-salir" onClick={onSalir}>
            🚪 Salir
          </button>
        </div>
      </aside>
    </>
  );
}
