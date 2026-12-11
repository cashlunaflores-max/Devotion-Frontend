import { useState } from 'react'
import { mensajeError } from '../../api'
import { crearSede } from '../services/usuariosService'
import SlideOver from '../components/SlideOver'
import Campo, { inputClase } from '../components/Campo'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

const FORM_ID = 'form-crear-sede'

export default function PanelCrearSede({ onCerrar, onExito }) {
  const [nombreSede, setNombreSede] = useState('')
  const [tipo, setTipo] = useState('')
  const [errores, setErrores] = useState({})
  const [errorServidor, setErrorServidor] = useState('')
  const [guardando, setGuardando] = useState(false)

  const guardar = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!nombreSede.trim()) e.nombreSede = 'El nombre de la sede es obligatorio'
    if (!tipo) e.tipo = 'Selecciona el tipo de sede'
    setErrores(e)
    if (Object.keys(e).length > 0) return

    setGuardando(true)
    setErrorServidor('')
    try {
      await crearSede({ nombre_sede: nombreSede, tipo })
      onExito('Sede creada correctamente')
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
    <SlideOver titulo="Nueva sede" onCerrar={onCerrar} bloqueado={guardando} footer={footer}>
      <form id={FORM_ID} onSubmit={guardar} noValidate className="space-y-4">
        <Campo etiqueta="Nombre de sede" obligatorio error={errores.nombreSede} htmlFor="cr-nombre-sede">
          <input
            id="cr-nombre-sede"
            value={nombreSede}
            onChange={(e) => {
              setNombreSede(e.target.value)
              setErrores((x) => ({ ...x, nombreSede: '' }))
            }}
            placeholder="Ej: Tarija - Centro"
            className={inputClase(errores.nombreSede)}
          />
        </Campo>

        <Campo etiqueta="Tipo" obligatorio error={errores.tipo} htmlFor="cr-tipo-sede">
          <select
            id="cr-tipo-sede"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value)
              setErrores((x) => ({ ...x, tipo: '' }))
            }}
            className={`${inputClase(errores.tipo)} cursor-pointer`}
          >
            <option value="">Selecciona un tipo</option>
            <option value="Tienda">Tienda</option>
            <option value="Almacen">Almacén</option>
          </select>
        </Campo>
      </form>
    </SlideOver>
  )
}