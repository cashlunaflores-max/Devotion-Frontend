import { getUsuario, cerrarSesion } from '../utils/session';

// Se muestra cuando el login es correcto pero el rol todavía no tiene pantalla construida.
export default function SinPantalla({ onSalir }) {
  const usuario = getUsuario();
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#F8FAFC',
        fontFamily: 'Inter, system-ui, sans-serif',
        color: '#0F172A',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: 420 }}>
        <div style={{ fontSize: 40 }}>🚧</div>
        <h1 style={{ fontSize: 22, margin: '12px 0 8px' }}>Tu pantalla aún no está disponible</h1>
        <p style={{ color: '#64748B', margin: '0 0 20px' }}>
          {usuario
            ? `El rol "${usuario.nombre_rol}" todavía no tiene un módulo en el sistema.`
            : 'No hay una sesión activa.'}
        </p>
        <button
          type="button"
          onClick={() => {
            cerrarSesion();
            onSalir();
          }}
          style={{
            background: '#2563EB',
            color: '#fff',
            border: 0,
            borderRadius: 8,
            padding: '10px 18px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Volver al inicio de sesión
        </button>
      </div>
    </div>
  );
}
