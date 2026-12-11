import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { normalizar } from '../../utils/texto';
import './styles/ventas.css';

import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import EmptyState from './components/EmptyState';
import { ToastProvider } from './components/ToastProvider';
import { VentasProvider } from './context/VentasContext';


// Cada sección se descarga recién cuando se abre (React.lazy).
const Inicio = lazy(() => import('./pages/Inicio'));
const NuevaVenta = lazy(() => import('./pages/NuevaVenta'));
const HistorialVentas = lazy(() => import('./pages/HistorialVentas'));
const Reservas = lazy(() => import('./pages/Reservas'));
const Clientes = lazy(() => import('./pages/Clientes'));
const StockPrecios = lazy(() => import('./pages/StockPrecios'));
const CatalogoSoloLectura = lazy(() => import('../../components/CatalogoSoloLectura'));
const Recepciones = lazy(() => import('./pages/Recepciones'));

// `persistente`: se mantiene montada al cambiar de sección para no perder la venta en curso.
const VISTAS = [
  { id: 'inicio', etiqueta: 'Inicio', titulo: 'Resumen del día', icono: '🏠', Componente: Inicio },
  { id: 'nueva-venta', etiqueta: 'Nueva venta', titulo: 'Punto de venta', icono: '🛒', Componente: NuevaVenta, destacado: true, persistente: true },
  { id: 'ventas', etiqueta: 'Ventas', titulo: 'Historial de ventas', icono: '🧾', Componente: HistorialVentas },
  { id: 'reservas', etiqueta: 'Reservas', titulo: 'Reservas de clientes', icono: '🔖', Componente: Reservas },
  { id: 'clientes', etiqueta: 'Clientes', titulo: 'Clientes', icono: '👥', Componente: Clientes },
  { id: 'stock', etiqueta: 'Stock y precios', titulo: 'Stock y precios de la tienda', icono: '📦', Componente: StockPrecios },
  { id: 'catalogo', etiqueta: 'Catálogo', titulo: 'Catálogo de productos', icono: '📚', Componente: CatalogoSoloLectura },
  { id: 'recepciones', etiqueta: 'Recepciones', titulo: 'Recepción de traslados', icono: '🚚', Componente: Recepciones },
];

const vistaDesdeHash = () => {
  const id = window.location.hash.replace('#', '');
  return VISTAS.some((v) => v.id === id) ? id : 'inicio';
};

/*
  Pantalla del rol Vendedor. Recibe { usuario, onSalir } desde App.jsx.
  Navegación interna por estado (+ hash en la URL para que F5 conserve la sección).
*/
export default function VentasApp({ usuario, onSalir }) {
  const [vista, setVista] = useState(vistaDesdeHash);
  const [visitadas, setVisitadas] = useState(() => new Set([vistaDesdeHash()]));
  const [menuAbierto, setMenuAbierto] = useState(false);

  const irA = useCallback((id) => {
    if (!VISTAS.some((v) => v.id === id)) return;
    setVista(id);
    setVisitadas((s) => new Set(s).add(id));
    setMenuAbierto(false);
    window.history.replaceState(window.history.state, '', `#${id}`);
  }, []);

  const sedeValida = Boolean(usuario.id_sede) && normalizar(usuario.tipo_sede) === 'tienda';

  const contexto = useMemo(
    () => ({ usuario, idSede: usuario.id_sede, irA }),
    [usuario, irA],
  );

  const actual = VISTAS.find((v) => v.id === vista);

  return (
    <ToastProvider>
      <VentasProvider value={contexto}>
        <div className="vt-app">
          <Sidebar vistas={VISTAS} actual={vista} onCambiar={irA} usuario={usuario} onSalir={onSalir} abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />

          <div className="vt-main">
            <Topbar titulo={actual.titulo} usuario={usuario} onMenu={() => setMenuAbierto(true)} />

            <main className="vt-content">
              {!sedeValida ? (
                <EmptyState
                  icono="🏬"
                  titulo="No tienes una tienda asignada"
                  texto="Para vender necesitas estar asignado a una sede de tipo Tienda. Pídele a RRHH que revise tu usuario."
                />
              ) : (
                <Suspense fallback={<div style={{ padding: 24, color: '#64748b' }}>Cargando…</div>}>
                {VISTAS.map(({ id, Componente, persistente }) => {
                  const activa = id === vista;
                  if (!activa && !(persistente && visitadas.has(id))) return null;
                  return (
                    <div key={id} hidden={!activa}>
                      <Componente />
                    </div>
                  );
                })}
                </Suspense>
              )}
            </main>
          </div>
        </div>
      </VentasProvider>
    </ToastProvider>
  );
}
