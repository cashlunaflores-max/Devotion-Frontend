import { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';

import Login from './pages/Login';
import PantallaCarga from './components/PantallaCarga';
import SinPantalla from './components/SinPantalla';
import { PANTALLAS, buscarPantalla, rutaInicial } from './config/roles';
import { getUsuario, cerrarSesion } from './utils/session';

/*
  FLUJO
  1. El Login guarda el usuario en localStorage ('devotion_user') y navega a rutaInicial(nombre_rol).
  2. Cada pantalla de rol vive detrás de <GuardaRol>, que:
       - sin sesión            → manda a /login
       - sesión de OTRO rol    → manda a la pantalla que sí le corresponde
       - rol correcto          → renderiza la pantalla (lazy) con { usuario, onSalir }
  3. Cada pantalla recibe `usuario` y `onSalir` por props: no depende del router.
*/

function GuardaRol({ pantalla }) {
  const navigate = useNavigate();
  const usuario = getUsuario();

  if (!usuario) return <Navigate to="/login" replace />;

  const propia = buscarPantalla(usuario.nombre_rol);
  if (propia?.ruta !== pantalla.ruta) {
    return <Navigate to={rutaInicial(usuario.nombre_rol)} replace />;
  }

  const salir = () => {
    cerrarSesion();
    navigate('/login', { replace: true });
  };

  const { Pantalla } = pantalla;
  return <Pantalla usuario={usuario} onSalir={salir} />;
}

// "/" y rutas desconocidas: cada quien va a lo suyo.
function RedirigirSegunSesion() {
  const usuario = getUsuario();
  return <Navigate to={usuario ? rutaInicial(usuario.nombre_rol) : '/login'} replace />;
}

// Si ya hay sesión, el login no tiene sentido: ir directo a la pantalla del rol.
function RutaLogin() {
  const usuario = getUsuario();
  if (usuario) return <Navigate to={rutaInicial(usuario.nombre_rol)} replace />;
  return <Login />;
}

function RutaSinPantalla() {
  const navigate = useNavigate();
  return <SinPantalla onSalir={() => navigate('/login', { replace: true })} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PantallaCarga />}>
        <Routes>
          <Route path="/login" element={<RutaLogin />} />

          {PANTALLAS.map((pantalla) => (
            <Route
              key={pantalla.ruta}
              path={`${pantalla.ruta}/*`}
              element={<GuardaRol pantalla={pantalla} />}
            />
          ))}

          <Route path="/sin-pantalla" element={<RutaSinPantalla />} />
          <Route path="*" element={<RedirigirSegunSesion />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
