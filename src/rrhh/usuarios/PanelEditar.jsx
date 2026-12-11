import { useEffect, useState } from 'react'
import { mensajeError } from '../../api'
import { obtenerUsuario, actualizarUsuario } from '../services/usuariosService'
import SlideOver from '../components/SlideOver'
import Campo, { inputClase } from '../components/Campo'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

const FORM_ID = 'form-editar-usuario'
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function PanelEditar({ usuario, roles, sedes, onCerrar, onExito }) {
  const [form, setForm] = useState(null)
  const [errores, setErrores] = useState({})
  const [errorCarga, setErrorCarga] = useState('')
  const [errorServidor, setErrorServidor] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Se pide el detalle completo, porque la tabla no trae apellido ni teléfono.
  useEffect(() => {
    let vigente = true
    obtenerUsuario(usuario.id_usuario)
      .then(
        (d) =>
          vigente &&
          setForm({
            nombre: d.nombre ?? '',
            apellido: d.apellido ?? '',
            correo: d.correo ?? '',
            telefono: d.telefono ?? '',
            id_rol: d.id_rol != null ? String(d.id_rol) : '',
            id_sede: d.id_sede != null ? String(d.id_sede) : '',
            quitar_sede: false,
          }),
      )
      .catch((e) => vigente && setErrorCarga(mensajeError(e)))
    return () => {
      vigente = false
    }
  }, [usuario.id_usuario])

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }))
    setErrores((x) => ({ ...x, [campo]: '' }))
  }

  const validar = () => {
    const e = {}
    if (!form.nombre.trim()) e.nombre = 'El nombre es obligatorio'
    if (!form.apellido.trim()) e.apellido = 'El apellido es obligatorio'
    if (!form.correo.trim()) e.correo = 'El correo es obligatorio'
    else if (!CORREO_VALIDO.test(form.correo.trim())) e.correo = 'Escribe un correo válido'
    if (!form.id_rol) e.id_rol = 'Elige un rol'
    return e
  }

  const guardar = async (ev) => {
    ev.preventDefault()
    const e = validar()
    setErrores(e)
    if (Object.keys(e).length > 0) return
    setGuardando(true)
    setErrorServidor('')
    try {
      await actualizarUsuario(usuario.id_usuario, form)
      onExito('Usuario actualizado correctamente')
    } catch (err) {
      setErrorServidor(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const footer = (
    <div className="space-y-3">
      {errorServidor && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorServidor}
        </div>
      )}
      <div className="flex justify-end gap-3">
        <BotonSecundario onClick={onCerrar} disabled={guardando}>
          Cancelar
        </BotonSecundario>
        <BotonPrimario type="submit" form={FORM_ID} cargando={guardando} disabled={!form}>
          Guardar
        </BotonPrimario>
      </div>
    </div>
  )

  return (
    <SlideOver titulo="Editar usuario" onCerrar={onCerrar} bloqueado={guardando} footer={footer}>
      {errorCarga && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorCarga}
        </div>
      )}

      {!form && !errorCarga && (
        <div className="space-y-5">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <div className="mb-2 h-3 w-20 animate-pulse rounded bg-slate-200" />
              <div className="h-10 animate-pulse rounded-md bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {form && (
        <form id={FORM_ID} onSubmit={guardar} noValidate className="space-y-4">
          <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="ed-nombre">
            <input id="ed-nombre" value={form.nombre} onChange={cambiar('nombre')} className={inputClase(errores.nombre)} />
          </Campo>

          <Campo etiqueta="Apellido" obligatorio error={errores.apellido} htmlFor="ed-apellido">
            <input id="ed-apellido" value={form.apellido} onChange={cambiar('apellido')} className={inputClase(errores.apellido)} />
          </Campo>

          <Campo etiqueta="Correo" obligatorio error={errores.correo} htmlFor="ed-correo">
            <input id="ed-correo" type="email" value={form.correo} onChange={cambiar('correo')} className={inputClase(errores.correo)} />
          </Campo>

          <Campo etiqueta="Teléfono" htmlFor="ed-telefono">
            <input id="ed-telefono" value={form.telefono} onChange={cambiar('telefono')} className={inputClase(false)} />
          </Campo>

          <Campo etiqueta="Rol" obligatorio error={errores.id_rol} htmlFor="ed-rol">
            <select id="ed-rol" value={form.id_rol} onChange={cambiar('id_rol')} className={`${inputClase(errores.id_rol)} cursor-pointer`}>
              <option value="">Selecciona un rol</option>
              {roles.map((r) => (
                <option key={r.id_rol} value={r.id_rol}>
                  {r.nombre_rol}
                </option>
              ))}
            </select>
          </Campo>

          <Campo etiqueta="Sede" htmlFor="ed-sede">
            <select
              id="ed-sede"
              value={form.quitar_sede ? '' : form.id_sede}
              onChange={cambiar('id_sede')}
              disabled={form.quitar_sede}
              className={`${inputClase(false)} cursor-pointer`}
            >
              <option value="">Sin sede asignada</option>
              {sedes.map((s) => (
                <option key={s.id_sede} value={s.id_sede}>
                  {s.nombre_sede}
                </option>
              ))}
            </select>
          </Campo>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
            <span className="text-sm font-medium text-slate-700">Quitar sede asignada</span>
            <button
              type="button"
              role="switch"
              aria-checked={form.quitar_sede}
              aria-label="Quitar sede asignada"
              onClick={() => setForm((f) => ({ ...f, quitar_sede: !f.quitar_sede }))}
              className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${
                form.quitar_sede ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  form.quitar_sede ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>
        </form>
      )}
    </SlideOver>
  )
}
