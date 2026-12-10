// Fallback de <Suspense> mientras se descarga la pantalla del rol.
export default function PantallaCarga() {
  return (
    <div
      role="status"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#0F172A',
        color: '#E2E8F0',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      Cargando tu espacio de trabajo…
    </div>
  );
}
