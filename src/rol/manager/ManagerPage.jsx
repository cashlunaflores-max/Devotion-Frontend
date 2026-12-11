import { lazy, Suspense, useState } from 'react';
import './styles/manager.css';
import { ToastProvider } from './components/Toast';
import Sidebar, { SECCIONES } from './components/Sidebar';
import Topbar from './components/Topbar';
import { Spinner } from './components/States';

// Cada sección se descarga recién cuando se abre (React.lazy).
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const Precios = lazy(() => import('./pages/Precios'));
const Compras = lazy(() => import('./pages/Compras'));
const Inventario = lazy(() => import('./pages/Inventario'));
const Ventas = lazy(() => import('./pages/Ventas'));
const Equipo = lazy(() => import('./pages/Equipo'));

// Pantalla completa del rol Manager. App.jsx (GuardaRol) le pasa { usuario, onSalir }, igual que a los demás roles.
export default function ManagerPage({ usuario: user, onSalir: onLogout }) {
  const [seccion, setSeccion] = useState('dashboard');
  const [menuAbierto, setMenuAbierto] = useState(false);

  const paginas = {
    dashboard: <Dashboard onNavigate={setSeccion} />,
    catalogo: <Catalogo usuario={user} />,
    precios: <Precios user={user} />,
    compras: <Compras />,
    inventario: <Inventario />,
    ventas: <Ventas />,
    equipo: <Equipo />,
  };
  const actual = SECCIONES.find((s) => s.id === seccion);

  return (
    <ToastProvider>
      <div className="mg-app">
        <Sidebar active={seccion} onSelect={setSeccion} user={user} onLogout={onLogout} open={menuAbierto} onClose={() => setMenuAbierto(false)} />
        <div className="mg-main">
          <Topbar title={actual?.label} user={user} onMenu={() => setMenuAbierto(true)} />
          <main className="mg-content" key={seccion}>
            <Suspense fallback={<Spinner />}>{paginas[seccion]}</Suspense>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
