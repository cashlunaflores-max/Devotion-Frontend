import { lazy, Suspense, useState } from 'react';
import './styles/encargadoDeposito.css';
import { sinTildes } from './utils/formato';
import { ToastProvider } from './components/Toast';
import Sidebar from './components/Sidebar';
import Encabezado from './components/Encabezado';
import { Cargando, Vacio } from './components/Estados';

// Cada sección se descarga recién cuando el usuario la abre (React.lazy).
const Resumen = lazy(() => import('./pages/Resumen'));
const Recepciones = lazy(() => import('./pages/Recepciones'));
const Inventario = lazy(() => import('./pages/Inventario'));
const Traslados = lazy(() => import('./pages/Traslados'));
const CatalogoSoloLectura = lazy(() => import('../../components/CatalogoSoloLectura'));
const Reclamos = lazy(() => import('./pages/Reclamos'));

const SECCIONES = [
  { id: 'resumen', titulo: 'Resumen', icono: '📊', desc: 'Cómo va el almacén hoy' },
  { id: 'recepciones', titulo: 'Recepciones', icono: '📥', desc: 'Recibe la mercadería que llega a Zofri' },
  { id: 'inventario', titulo: 'Inventario', icono: '📦', desc: 'Stock por producto y unidades individuales' },
  { id: 'traslados', titulo: 'Traslados', icono: '🚚', desc: 'Despacha ítems del almacén a las tiendas' },
  { id: 'reclamos', titulo: 'Reclamos', icono: '⚠️', desc: 'Faltantes y productos dañados' },
  { id: 'catalogo', titulo: 'Catálogo', icono: '📚', desc: 'Productos, marcas y categorías' },
];

const PAGINAS = { resumen: Resumen, recepciones: Recepciones, inventario: Inventario, traslados: Traslados, reclamos: Reclamos, catalogo: CatalogoSoloLectura };

export default function EncargadoDeposito({ usuario, onSalir }) {
  const [seccion, setSeccion] = useState('resumen');
  const actual = SECCIONES.find((s) => s.id === seccion);
  const Pagina = PAGINAS[seccion];

  // El almacén se identifica con la sede del login (tipo "Almacen").
  const tieneAlmacen = Boolean(usuario?.id_sede) && sinTildes(usuario?.tipo_sede) === 'almacen';

  return (
    <ToastProvider>
      <div className="ed-app">
        <Sidebar secciones={SECCIONES} seccion={seccion} onSeccion={setSeccion} usuario={usuario} onSalir={onSalir} />
        <div className="ed-main">
          <Encabezado titulo={actual.titulo} descripcion={actual.desc} sede={usuario.nombre_sede || 'Sin sede'} />
          <main className="ed-content">
            {tieneAlmacen ? (
              <Suspense fallback={<Cargando />}>
                <Pagina usuario={usuario} onIr={setSeccion} />
              </Suspense>
            ) : (
              <Vacio
                icono="🏭"
                titulo="Tu usuario no tiene un almacén asignado"
                texto="Pide a RRHH que te asigne la sede Almacén Zofri para poder operar."
              />
            )}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
