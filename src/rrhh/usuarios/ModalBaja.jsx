import { useState } from 'react'
import { mensajeError } from '../../api'
import { darDeBaja } from '../services/usuariosService'
import Modal from '../components/Modal'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

export default function ModalBaja({ usuario, onCerrar, onExito }) {
  const [errorForm, setErrorForm] = useState('')
  const [procesando, setProcesando] = useState(false)

  const confirmar = async () => {
    setProcesando(true)
    setErrorForm('')
    try {
      await darDeBaja(usuario.id_usuario)
      onExito('Usuario dado de baja')
    } catch (err) {
      setErrorForm(mensajeError(err))
    } finally {
      setProcesando(false)
    }
  }

  const footer = (
    <div className="space-y-3">
      {errorForm && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorForm}
        </div>
      )}
      <div className="flex justify-end gap-3">
        <BotonSecundario onClick={onCerrar} disabled={procesando}>
          Cancelar
        </BotonSecundario>
        <BotonPrimario peligro cargando={procesando} textoCargando="Procesando..." onClick={confirmar}>
          Dar de baja
        </BotonPrimario>
      </div>
    </div>
  )

  return (
    <Modal titulo="Dar de baja" onCerrar={onCerrar} bloqueado={procesando} footer={footer}>
      <p className="text-sm text-slate-600">
        ¿Seguro que deseas dar de baja a <strong className="text-slate-900">{usuario.nombre_completo}</strong>?
        El usuario pasará a inactivo y no podrá iniciar sesión.
      </p>
    </Modal>
  )
}
