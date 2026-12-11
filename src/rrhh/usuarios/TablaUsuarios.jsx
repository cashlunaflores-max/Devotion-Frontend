import { useEffect, useMemo, useState } from 'react'
import { Search, Plus } from 'lucide-react'
import { mensajeError } from '../../api'
import { listarUsuarios, listarRoles, listarSedes } from '../services/usuariosService'
import { formatearFecha, Insignia } from '../components/formato'
import Paginacion from '../components/Paginacion'
import MenuAcciones from '../components/MenuAcciones'
import PanelDetalle from './PanelDetalle'
import PanelEditar from './PanelEditar'
import ModalCredenciales from './ModalCredenciales'
import ModalBaja from './ModalBaja'
import PanelCrearUsuario from './PanelCrearUsuario'

const CAMPO =
  'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

const COLUMNAS = ['ID', 'Nombre completo', 'User name', 'Correo', 'Rol', 'Sede', 'Ingreso', 'Estado', '']

const normalizar = (t) =>
  (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function TablaUsuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [roles, setRoles] = useState([])
  const [sedes, setSedes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const [busqueda, setBusqueda] = useState('')
  const [idRol, setIdRol] = useState('')
  const [idSede, setIdSede] = useState('')
  const [incluirInactivos, setIncluirInactivos] = useState(false)

  const [pagina, setPagina] = useState(1)
  const [porPagina, setPorPagina] = useState(15)

  const [panel, setPanel] = useState(null) // { tipo, usuario }
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0) // sube cuando hay que volver a pedir la lista

  useEffect(() => {
    listarRoles().then(setRoles).catch(() => {})
    listarSedes().then(setSedes).catch(() => {})
  }, [])

  // Los filtros de rol, sede e inactivos se piden al servidor.
  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError('')
    listarUsuarios({ idRol, idSede, incluirInactivos })
      .then((datos) => vigente && setUsuarios(datos))
      .catch((e) => vigente && setError(mensajeError(e)))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [idRol, idSede, incluirInactivos, version])

  // El buscador filtra en el navegador, sin tildes ni mayúsculas.
  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim())
    if (!q) return usuarios
    return usuarios.filter((u) =>
      [u.nombre_completo, u.correo, u.user_name].some((c) => normalizar(c).includes(q)),
    )
  }, [usuarios, busqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtrados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)

  const cambiarFiltro = (setter) => (valor) => {
    setter(valor)
    setPagina(1)
  }

  const mostrarAviso = (texto) => {
    setAviso(texto)
    setTimeout(() => setAviso(''), 3000)
  }

  const cerrarPanel = () => setPanel(null)

  // Cuando una acción termina bien: se cierra el panel, se recarga la lista y se avisa.
  const exito = (mensaje) => {
    setPanel(null)
    setVersion((v) => v + 1)
    mostrarAviso(mensaje)
  }

  return (
    <div>
      {/* Aviso flotante (esquina superior derecha) */}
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
        <div className="relative min-w-[220px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => cambiarFiltro(setBusqueda)(e.target.value)}
            placeholder="Buscar por nombre, correo o user_name..."
            className={`${CAMPO} w-full pl-9`}
          />
        </div>

        <select
          value={idRol}
          onChange={(e) => cambiarFiltro(setIdRol)(e.target.value)}
          className={`${CAMPO} cursor-pointer`}
        >
          <option value="">Todos los roles</option>
          {roles.map((r) => (
            <option key={r.id_rol} value={r.id_rol}>
              {r.nombre_rol}
            </option>
          ))}
        </select>

        <select
          value={idSede}
          onChange={(e) => cambiarFiltro(setIdSede)(e.target.value)}
          className={`${CAMPO} cursor-pointer`}
        >
          <option value="">Todas las sedes</option>
          {sedes.map((s) => (
            <option key={s.id_sede} value={s.id_sede}>
              {s.nombre_sede}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={incluirInactivos}
            onChange={(e) => cambiarFiltro(setIncluirInactivos)(e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
          />
          Mostrar inactivos
        </label>

        <button
          onClick={() => setPanel({ tipo: 'crear' })}
          className="ml-auto flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-all hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Usuario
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
                    } ${i === COLUMNAS.length - 1 ? 'sticky right-0 bg-slate-50' : ''}`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cargando &&
                Array.from({ length: 8 }, (_, f) => (
                  <tr key={f} className="h-14 border-b border-slate-100">
                    {COLUMNAS.map((_, c) => (
                      <td key={c} className="px-4">
                        <div className="h-4 animate-pulse rounded bg-slate-200" />
                      </td>
                    ))}
                  </tr>
                ))}

              {!cargando &&
                visibles.map((u) => (
                  <tr
                    key={u.id_usuario}
                    className="group h-14 border-b border-slate-100 transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 text-center text-slate-500">{u.id_usuario}</td>
                    <td className="px-4 font-medium text-slate-900">{u.nombre_completo}</td>
                    <td className="px-4 text-slate-600">{u.user_name}</td>
                    <td className="px-4 text-slate-600">{u.correo}</td>
                    <td className="px-4 text-slate-600">{u.nombre_rol}</td>
                    <td className="px-4 text-slate-600">{u.nombre_sede || '-'}</td>
                    <td className="px-4 text-slate-600">{formatearFecha(u.fecha_ingreso)}</td>
                    <td className="px-4">
                      <Insignia activo={u.activo} />
                    </td>
                    <td className="sticky right-0 bg-white px-4 text-right transition-colors group-hover:bg-slate-50">
                      <MenuAcciones
                        inactivo={!u.activo}
                        onElegir={(accion) => setPanel({ tipo: accion, usuario: u })}
                      />
                    </td>
                  </tr>
                ))}

              {!cargando && !error && visibles.length === 0 && (
                <tr>
                  <td colSpan={COLUMNAS.length} className="px-4 py-12 text-center text-slate-500">
                    No se encontraron usuarios con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Paginacion
          total={filtrados.length}
          pagina={paginaActual}
          porPagina={porPagina}
          onPagina={setPagina}
          onPorPagina={(n) => {
            setPorPagina(n)
            setPagina(1)
          }}
          etiqueta="usuarios"
        />
      </div>

      {/* Paneles y ventanas de cada acción */}
      {panel?.tipo === 'detalle' && <PanelDetalle usuario={panel.usuario} onCerrar={cerrarPanel} />}
      {panel?.tipo === 'editar' && (
        <PanelEditar
          usuario={panel.usuario}
          roles={roles}
          sedes={sedes}
          onCerrar={cerrarPanel}
          onExito={exito}
        />
      )}
      {panel?.tipo === 'credenciales' && (
        <ModalCredenciales usuario={panel.usuario} onCerrar={cerrarPanel} onExito={exito} />
      )}
      {panel?.tipo === 'baja' && (
        <ModalBaja usuario={panel.usuario} onCerrar={cerrarPanel} onExito={exito} />
      )}
      {panel?.tipo === 'crear' && (
         <PanelCrearUsuario
          roles={roles}
          sedes={sedes}
          onCerrar={cerrarPanel}
           onExito={exito}
         />
      )}
    </div>
  )
}
