export default function Topbar({ titulo, usuario, onMenu }) {
  return (
    <header className="vt-topbar">
      <button type="button" className="vt-topbar__menu" onClick={onMenu} aria-label="Abrir menú">
        ☰
      </button>
      <h1 className="vt-topbar__titulo">{titulo}</h1>
      {usuario.nombre_sede && (
        <span className="vt-chip" title="Tu sede de trabajo">
          🏬 {usuario.nombre_sede}
        </span>
      )}
    </header>
  );
}
