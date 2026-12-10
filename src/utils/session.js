// Sesión del usuario. El login guarda aquí el objeto que devuelve POST /api/auth/login.
// (No hay JWT: el backend no valida permisos, el frontend decide qué pantalla mostrar.)
const CLAVE = 'devotion_user';

export function getUsuario() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

export function guardarUsuario(usuario) {
  localStorage.setItem(CLAVE, JSON.stringify(usuario));
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE);
}
