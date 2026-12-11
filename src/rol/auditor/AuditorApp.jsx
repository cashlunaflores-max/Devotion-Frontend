import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Filter,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import '../../rrhh/rrhh.css';

const DASHBOARD_GENERAL_URL =
  import.meta.env.VITE_METABASE_URL ||
  'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/cc3bc779-fddb-4d46-8949-9c6b942dc469';

const MODULOS_AUDITORIA = [
  {
    id: 'todos',
    label: 'Todos los módulos',
    url: DASHBOARD_GENERAL_URL,
    criterio: 'Contrastar consistencia global entre Inventario, Kardex, Recepción Producto y Fact Ventas.',
  },
  {
    id: 'inventario',
    label: 'Inventario y Stock',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/890ea092-419a-46b7-bdfc-30760ad4e77b',
    criterio: 'Verificar costo unitario por estado de ítem (sk_estado_item) y coherencia de existencias.',
  },
  {
    id: 'kardex',
    label: 'Compras y Costos',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/aa03590a-e699-4ca6-a589-74c9542acbb6',
    criterio: 'Revisar montos en USD por tipo de evento (sk_tipo_evento) y trazabilidad de movimientos.',
  },
  {
    id: 'recepcion',
    label: 'Recepción y Calidad',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/108c1fef-08cd-43c5-9e23-09a786280452',
    criterio: 'Auditar recuento acumulativo por sede y cuadre de ingresos recibidos.',
  },
  {
    id: 'ventas',
    label: 'Ventas y Margenes',
    url: 'https://metabase-production-b37f7eb6.up.railway.app/public/dashboard/568fc87b-1a8e-44b6-ae2d-df6d1d61f5dc',
    criterio: 'Validar distribución de ventas en dw.fact_ventas y correspondencia con los registros cargados.',
  },
];

const STORAGE_KEY = 'devotion_bitacora_auditoria_v1';

const HALLAZGOS_INICIALES = [
  {
    id: 'init-1',
    modulo: 'Fact Ventas',
    severidad: 'Media',
    observacion: 'Verificar cuadre de registros en dw.fact_ventas tras ejecución de ETL.',
    revisado: false,
    fecha: new Date().toLocaleDateString(),
  },
];

export default function AuditorApp({ usuario, onSalir }) {
  const [pestana, setPestana] = useState('tablero'); // 'tablero' | 'hallazgos'
  const [moduloActivo, setModuloActivo] = useState('todos');
  const [reloadKey, setReloadKey] = useState(0);

  const [hallazgos, setHallazgos] = useState(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : HALLAZGOS_INICIALES;
    } catch {
      return HALLAZGOS_INICIALES;
    }
  });

  const [nuevoModulo, setNuevoModulo] = useState('Fact Ventas');
  const [nuevaSeveridad, setNuevaSeveridad] = useState('Media');
  const [nuevaObservacion, setNuevaObservacion] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hallazgos));
    } catch {
      // Ignorar errores de almacenamiento si el navegador restringe localStorage
    }
  }, [hallazgos]);

  const infoModulo = useMemo(
    () => MODULOS_AUDITORIA.find((m) => m.id === moduloActivo) || MODULOS_AUDITORIA[0],
    [moduloActivo]
  );

  const pendientesCount = useMemo(
    () => hallazgos.filter((h) => !h.revisado).length,
    [hallazgos]
  );

  const agregarHallazgo = (e) => {
    e.preventDefault();
    const texto = nuevaObservacion.trim();
    if (!texto) return;

    const item = {
      id: `${Date.now()}`,
      modulo: nuevoModulo,
      severidad: nuevaSeveridad,
      observacion: texto,
      revisado: false,
      fecha: new Date().toLocaleDateString(),
    };

    setHallazgos((prev) => [item, ...prev]);
    setNuevaObservacion('');
  };

  const alternarRevisado = (id) => {
    setHallazgos((prev) =>
      prev.map((h) => (h.id === id ? { ...h, revisado: !h.revisado } : h))
    );
  };

  const eliminarHallazgo = (id) => {
    setHallazgos((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Encabezado del Auditor General */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-600/20 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">
              Panel de Auditoría y Control — Data Warehouse
            </h1>
            <p className="text-xs text-slate-400">
              {usuario?.nombre_completo || 'Roberto Vargas'} · {usuario?.nombre_rol || 'Auditor general'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setPestana('tablero')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
              pestana === 'tablero'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Inspección DW
          </button>

          <button
            type="button"
            onClick={() => setPestana('hallazgos')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
              pestana === 'hallazgos'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            Bitácora ({pendientesCount} pend.)
          </button>

          {pestana === 'tablero' && (
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-200 transition"
              title="Actualizar tablero"
            >
              <RefreshCw className="w-4 h-4" />
              Actualizar
            </button>
          )}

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

      {pestana === 'tablero' ? (
        <>
          <section className="bg-slate-900/70 border-b border-slate-800 px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 mr-1">
                <Filter className="w-3.5 h-3.5 text-emerald-400" />
                Módulo a auditar:
              </span>

              {MODULOS_AUDITORIA.map((m) => {
                const activo = m.id === moduloActivo;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModuloActivo(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      activo
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
              <span className="font-medium text-emerald-400">Criterio de control: </span>
              <span>{infoModulo.criterio}</span>
            </div>
          </section>

          <main className="flex-1 p-4">
            <div className="bg-white rounded-xl overflow-hidden shadow-lg border border-slate-800">
              <iframe
                key={`${reloadKey}-${moduloActivo}`}
                src={infoModulo.url}
                className="w-full h-[calc(100vh-185px)] border-0"
                title="Tablero de Auditoría - Metabase"
              />
            </div>
          </main>
        </>
      ) : (
        <main className="flex-1 p-6 max-w-5xl w-full mx-auto flex flex-col gap-6">
          <form
            onSubmit={agregarHallazgo}
            className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4"
          >
            <h2 className="text-base font-semibold text-white">
              Registrar observación o hallazgo de auditoría
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Módulo</label>
                <select
                  value={nuevoModulo}
                  onChange={(e) => setNuevoModulo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Inventario">Inventario</option>
                  <option value="Movimientos Kardex">Movimientos Kardex</option>
                  <option value="Recepción Producto">Recepción Producto</option>
                  <option value="Fact Ventas">Fact Ventas</option>
                  <option value="ETL / Data Warehouse">ETL / Data Warehouse</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Severidad</label>
                <select
                  value={nuevaSeveridad}
                  onChange={(e) => setNuevaSeveridad(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Observación</label>
              <input
                type="text"
                value={nuevaObservacion}
                onChange={(e) => setNuevaObservacion(e.target.value)}
                placeholder="Ej. Diferencia entre totales de recepción en Sede 2 y registros esperados..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white transition"
              >
                <Plus className="w-4 h-4" />
                Agregar hallazgo
              </button>
            </div>
          </form>

          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Hallazgos registrados ({hallazgos.length})
            </h3>

            {hallazgos.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                No hay observaciones registradas todavía.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {hallazgos.map((h) => (
                  <li
                    key={h.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-semibold text-emerald-400">{h.modulo}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          Severidad: {h.severidad}
                        </span>
                        <span className="text-slate-500">{h.fecha}</span>
                        {h.revisado && (
                          <span className="text-emerald-400 font-medium">· Revisado</span>
                        )}
                      </div>
                      <p
                        className={`text-sm ${
                          h.revisado ? 'line-through text-slate-500' : 'text-slate-200'
                        }`}
                      >
                        {h.observacion}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => alternarRevisado(h.id)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition"
                        title={h.revisado ? 'Marcar como pendiente' : 'Marcar como revisado'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarHallazgo(h.id)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-rose-300 transition"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}
    </div>
  );
}