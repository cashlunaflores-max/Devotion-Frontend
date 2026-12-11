import { useState } from 'react'
import { mensajeError } from '../../api'
import { crearRol } from '../services/usuariosService'
import SlideOver from '../components/SlideOver'
import Campo, { inputClase } from '../components/Campo'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

const FORM_ID = 'form-crear-rol'

export default function PanelCrearRol({ onCerrar, onExito }) {
  const [nombreRol, setNombreRol] = useState('')
  const [error, setError] = useState('')
  const [errorServidor, setErrorServidor] = useState('')
  const [guardando, setGuardando] = useState(false)

  const guardar = async (ev) => {
    ev.preventDefault()
    if (!nombreRol.trim()) {
      setError('El nombre del rol es obligatorio')
      return
    }
    setGuardando(true)
    setErrorServidor('')
    try {
      await crearRol({ nombre_rol: nombreRol })
      onExito('Rol creado correctamente')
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
    <SlideOver titulo="Nuevo rol" onCerrar={onCerrar} bloqueado={guardando} footer={footer}>
      <form id={FORM_ID} onSubmit={guardar} noValidate className="space-y-4">
        <Campo etiqueta="Nombre del rol" obligatorio error={error} htmlFor="cr-nombre-rol">
          <input
            id="cr-nombre-rol"
            value={nombreRol}
            onChange={(e) => {
              setNombreRol(e.target.value)
              setError('')
            }}
            placeholder="Ej: Supervisor de Inventario"
            className={inputClase(error)}
          />
        </Campo>
      </form>
    </SlideOver>
  )
}