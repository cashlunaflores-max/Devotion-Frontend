import { BarChart3, Filter, LogOut, Maximize2, Minimize2, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import '../../rrhh/rrhh.css';

const METABASE_URL =
  import.meta.env.VITE_METABASE_URL ||
  'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/cc3bc779-fddb-4d46-8949-9c6b942dc469';

  const MODULOS_FILTRO = [
  {
    id: 'todos',
    label: 'Todos los módulos',
    url: METABASE_URL, // tu dashboard con las 4 tarjetas
    resumen: 'Vista general del Data Warehouse: Inventario, Movimientos Kardex, Recepción Producto y Distribución Fact Ventas.',
    tip: 'Revisa los paneles del tablero para comparar costos, movimientos, recepciones y distribución de ventas.',
  },
  {
    id: 'inventario',
    label: 'Inventario y Stock',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/890ea092-419a-46b7-bdfc-30760ad4e77b',
    resumen: 'Enfoque en Inventario: Costo Unitario por Estado Item (USD) según sk_estado_item.',
    tip: 'Mostrando únicamente la tarjeta de Inventario.',
  },
  {
    id: 'kardex',
    label: 'Compras y Costos',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/aa03590a-e699-4ca6-a589-74c9542acbb6',
    resumen: 'Enfoque en Movimientos Kardex por Tipo de Evento (USD) según sk_tipo_evento.',
    tip: 'Mostrando únicamente la tarjeta de Movimientos Kardex.',
  },
  {
    id: 'recepcion',
    label: 'Recepción y Calidad',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/108c1fef-08cd-43c5-9e23-09a786280452',
    resumen: 'Enfoque en Recepción Producto: Recuento Acumulativo por Sede.',
    tip: 'Mostrando únicamente la tarjeta de Recepción Producto.',
  },
  {
    id: 'ventas',
    label: 'Ventas y Margenes',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/568fc87b-1a8e-44b6-ae2d-df6d1d61f5dc',
    resumen: 'Enfoque en Ventas: Distribución Fact Ventas (Pastel) con los registros cargados en el DW.',
    tip: 'Mostrando únicamente la gráfica de pastel de Distribución Fact Ventas.',
  },
];

export default function BiApp({ usuario, onSalir }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [moduloActivo, setModuloActivo] = useState('todos');
  const [vistaAmpliada, setVistaAmpliada] = useState(false);

  const infoModulo = useMemo(
    () => MODULOS_FILTRO.find((m) => m.id === moduloActivo) || MODULOS_FILTRO[0],
    [moduloActivo]
  );

  const iframeSrc = useMemo(() => infoModulo.url || METABASE_URL, [infoModulo]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra superior del Analista */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">
              Panel Analítico — Data Warehouse (OLAP)
            </h1>
            <p className="text-xs text-slate-400">
              {usuario?.nombre_completo || 'Analista Power BI'} · {usuario?.nombre_rol || 'Analista'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setVistaAmpliada((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-200 transition"
            title={vistaAmpliada ? 'Mostrar barra de filtros' : 'Ampliar tablero'}
          >
            {vistaAmpliada ? (
              <>
                <Minimize2 className="w-4 h-4" />
                Mostrar filtros
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                Ampliar vista
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-200 transition"
            title="Recargar dashboard"
          >
            <RefreshCw className="w-4 h-4" />
            Actualizar
          </button>

          <button
            type="button"
            onClick={onSalir}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </header>

      {/* Barra de filtros y contexto analítico */}
      {!vistaAmpliada && (
        <section className="bg-slate-900/70 border-b border-slate-800 px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 mr-1">
              <Filter className="w-3.5 h-3.5 text-indigo-400" />
              Filtrar enfoque:
            </span>

            {MODULOS_FILTRO.map((modulo) => {
              const activo = modulo.id === moduloActivo;
              return (
                <button
                  key={modulo.id}
                  type="button"
                  onClick={() => setModuloActivo(modulo.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activo
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {modulo.label}
                </button>
              );
            })}

            {moduloActivo !== 'todos' && (
              <button
                type="button"
                onClick={() => setModuloActivo('todos')}
                className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white underline underline-offset-2"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
            <span className="font-medium text-indigo-300">{infoModulo.label}: </span>
            <span>{infoModulo.resumen}</span>
          </div>
        </section>
      )}

      {/* Contenedor del Dashboard Metabase */}
      <main className="flex-1 p-4 flex flex-col gap-2">
        {!vistaAmpliada && (
          <p className="text-xs text-slate-400 px-1">{infoModulo.tip}</p>
        )}

        <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-lg border border-slate-800">
          <iframe
            key={`${reloadKey}-${moduloActivo}`}
            src={iframeSrc}
            className={`w-full border-0 ${
              vistaAmpliada ? 'h-[calc(100vh-96px)]' : 'h-[calc(100vh-185px)]'
            }`}
            title="Dashboard Data Warehouse - Metabase"
          />
        </div>
      </main>
    </div>
  );
}