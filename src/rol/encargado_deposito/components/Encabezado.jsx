export default function Encabezado({ titulo, descripcion, sede }) {
  const hoy = new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <header className="ed-header">
      <div>
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      <div className="ed-header__meta">
        <span className="ed-chip">📍 {sede}</span>
        <span className="ed-header__fecha">{hoy}</span>
      </div>
    </header>
  );
}
