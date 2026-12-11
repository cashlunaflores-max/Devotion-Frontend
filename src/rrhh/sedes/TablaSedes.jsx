import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { mensajeError } from '../../api'
import { listarSedes } from '../services/usuariosService'
import { Insignia } from '../components/formato'
import Paginacion from '../components/Paginacion'
import PanelCrearSede from './PanelCrearSede'

const CAMPO =
  'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

const COLUMNAS = ['ID', 'Nombre de Sede', 'Tipo', 'Estado']

export default function TablaSedes() {
  const [sedes, setSedes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [tipo, setTipo] = useState('')
  const [incluirInactivos, setIncluirInactivos] = useState(false)

  const [pagina, setPagina] = useState(1)
  const [porPagina, setPorPagina] = useState(15)

  const [abiertoCrear, setAbiertoCrear] = useState(false)
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError('')
    listarSedes({ tipo, incluirInactivos })
      .then((datos) => vigente && setSedes(datos))
      .catch((e) => vigente && setError(mensajeError(e)))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [tipo, incluirInactivos, version])

  const totalPaginas = Math.max(1, Math.ceil(sedes.length / porPagina))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = sedes.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)

  const exito = (mensaje) => {
    setAbiertoCrear(false)
    setVersion((v) => v + 1)
    setAviso(mensaje)
    setTimeout(() => setAviso(''), 3000)
  }

  return (
    <div>
      {aviso && (
        <div
          role="status"
          className="fixed right-6 top-20 z-[60] rounded-lg bg-slate-800 px-4 py-3 text-sm text-white shadow-lg"
        >
          {aviso}
        </div>
      )}

      {/* Barra de herramientas */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <select
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value)
            setPagina(1)
          }}
          className={`${CAMPO} cursor-pointer`}
        >
          <option value="">Todos</option>
          <option value="Tienda">Tienda</option>
          <option value="Almacen">Almacén</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={incluirInactivos}
            onChange={(e) => {
              setIncluirInactivos(e.target.checked)
              setPagina(1)
            }}
            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
          />
          Mostrar inactivas
        </label>

        <button
          onClick={() => setAbiertoCrear(true)}
          className="ml-auto flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-all hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nueva Sede
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tabla */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto rounded-t-xl">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {COLUMNAS.map((c, i) => (
                  <th
                    key={i}
                    className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 ${
                      i === 0 ? 'w-16 text-center' : ''
                    }`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cargando &&
                Array.from({ length: 5 }, (_, f) => (
                  <tr key={f} className="h-14 border-b border-slate-100">
                    {COLUMNAS.map((_, c) => (
                      <td key={c} className="px-4">
                        <div className="h-4 animate-pulse rounded bg-slate-200" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!cargando &&
                visibles.map((s) => (
                  <tr
                    key={s.id_sede}
                    className="h-14 border-b border-slate-100 transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 text-center text-slate-500">{s.id_sede}</td>
                    <td className="px-4 font-medium text-slate-900">{s.nombre_sede}</td>
                    <td className="px-4 text-slate-600">{s.tipo}</td>
                    <td className="px-4">
                      <Insignia activo={s.activo !== false} />
                    </td>
                  </tr>
                ))}

              {!cargando && !error && visibles.length === 0 && (
                <tr>
                  <td colSpan={COLUMNAS.length} className="px-4 py-12 text-center text-slate-500">
                    No se encontraron sedes con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Paginacion
          total={sedes.length}
          pagina={paginaActual}
          porPagina={porPagina}
          onPagina={setPagina}
          onPorPagina={(n) => {
            setPorPagina(n)
            setPagina(1)
          }}
          etiqueta="sedes"
        />
      </div>

      {abiertoCrear && (
        <PanelCrearSede onCerrar={() => setAbiertoCrear(false)} onExito={exito} />
      )}
    </div>
  )
}