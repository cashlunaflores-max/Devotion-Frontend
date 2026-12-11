import { useState } from 'react'
import { mensajeError } from '../../api'
import { crearUsuario } from '../services/usuariosService'
import SlideOver from '../components/SlideOver'
import Campo, { inputClase } from '../components/Campo'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

const FORM_ID = 'form-crear-usuario'
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function PanelCrearUsuario({ roles, sedes, onCerrar, onExito }) {
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    correo: '',
    telefono: '',
    id_rol: '',
    id_sede: '',
  })
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [guardando, setGuardando] = useState(false)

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
    if (!form.telefono.trim()) e.telefono = 'El teléfono es obligatorio'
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
      const resp = await crearUsuario(form)
      onExito(resp?.mensaje || 'Usuario creado correctamente')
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
        <BotonPrimario type="submit" form={FORM_ID} cargando={guardando}>
          Guardar
        </BotonPrimario>
      </div>
    </div>
  )

  return (
    <SlideOver titulo="Nuevo usuario" onCerrar={onCerrar} bloqueado={guardando} footer={footer}>
      <form id={FORM_ID} onSubmit={guardar} noValidate className="space-y-4">
        <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="cr-nombre">
          <input
            id="cr-nombre"
            value={form.nombre}
            onChange={cambiar('nombre')}
            placeholder="Ej: Carlos"
            className={inputClase(errores.nombre)}
          />
        </Campo>

        <Campo etiqueta="Apellido" obligatorio error={errores.apellido} htmlFor="cr-apellido">
          <input
            id="cr-apellido"
            value={form.apellido}
            onChange={cambiar('apellido')}
            placeholder="Ej: Mamani"
            className={inputClase(errores.apellido)}
          />
        </Campo>

        <Campo etiqueta="Correo" obligatorio error={errores.correo} htmlFor="cr-correo">
          <input
            id="cr-correo"
            type="email"
            value={form.correo}
            onChange={cambiar('correo')}
            placeholder="carlos.mamani@devotion.com"
            className={inputClase(errores.correo)}
          />
        </Campo>

        <Campo etiqueta="Teléfono" obligatorio error={errores.telefono} htmlFor="cr-telefono">
          <input
            id="cr-telefono"
            value={form.telefono}
            onChange={cambiar('telefono')}
            placeholder="70012345"
            className={inputClase(errores.telefono)}
          />
        </Campo>

        <Campo etiqueta="Rol" obligatorio error={errores.id_rol} htmlFor="cr-rol">
          <select
            id="cr-rol"
            value={form.id_rol}
            onChange={cambiar('id_rol')}
            className={`${inputClase(errores.id_rol)} cursor-pointer`}
          >
            <option value="">Selecciona un rol</option>
            {roles.map((r) => (
              <option key={r.id_rol} value={r.id_rol}>
                {r.nombre_rol}
              </option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Sede" htmlFor="cr-sede">
          <select
            id="cr-sede"
            value={form.id_sede}
            onChange={cambiar('id_sede')}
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

        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800">
          El sistema generará automáticamente el <strong>user_name</strong> (<code>nombre.apellido</code>) y su contraseña inicial al guardar.
        </div>
      </form>
    </SlideOver>
  )
}