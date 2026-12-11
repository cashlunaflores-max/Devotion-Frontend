import { BarChart3, LogOut, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import '../../rrhh/rrhh.css';

const METABASE_URL =
  import.meta.env.VITE_METABASE_URL ||
  'http://metabase-production-b37f7eb6.up.railway.app/public/dashboard/cc3bc779-fddb-4d46-8949-9c6b942dc469';

export default function BiApp({ usuario, onSalir }) {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra superior del Analista */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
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
            onClick={() => setReloadKey((k) => k + 1)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-200 transition"
            title="Recargar dashboard"
          >
            <RefreshCw className="w-4 h-4" />
            Actualizar
          </button>

          <button
            onClick={onSalir}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </header>

      {/* Contenedor del Dashboard Metabase */}
      <main className="flex-1 p-4 flex flex-col">
        <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-lg border border-slate-800">
          <iframe
            key={reloadKey}
            src={METABASE_URL}
            className="w-full h-[calc(100vh-110px)] border-0"
            title="Dashboard Data Warehouse - Metabase"
          />
        </div>
      </main>
    </div>
  );
}