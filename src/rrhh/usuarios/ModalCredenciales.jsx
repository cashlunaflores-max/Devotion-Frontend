import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { mensajeError } from '../../api'
import { cambiarCredenciales } from '../services/usuariosService'
import Modal from '../components/Modal'
import Campo, { inputClase } from '../components/Campo'
import { BotonPrimario, BotonSecundario } from '../components/Boton'

const FORM_ID = 'form-credenciales'

export default function ModalCredenciales({ usuario, onCerrar, onExito }) {
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)

  const guardar = async (ev) => {
    ev.preventDefault()
    if (!userName.trim() && !password) {
      setErrorForm('Escribe un user name o una contraseña para continuar.')
      return
    }
    setGuardando(true)
    setErrorForm('')
    try {
      await cambiarCredenciales(usuario.id_usuario, { user_name: userName, password })
      onExito('Credenciales actualizadas correctamente')
    } catch (err) {
      setErrorForm(mensajeError(err))
    } finally {
      setGuardando(false)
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
    <Modal titulo="Cambiar credenciales" onCerrar={onCerrar} bloqueado={guardando} footer={footer}>
      <p className="mb-4 text-sm text-slate-500">
        Usuario: <span className="font-medium text-slate-700">{usuario.nombre_completo}</span>. Deja en
        blanco lo que no quieras cambiar.
      </p>

      <form id={FORM_ID} onSubmit={guardar} noValidate className="space-y-4">
        <Campo etiqueta="Nuevo user name" htmlFor="cr-user">
          <input
            id="cr-user"
            value={userName}
            onChange={(e) => {
              setUserName(e.target.value)
              setErrorForm('')
            }}
            placeholder={usuario.user_name}
            autoComplete="off"
            className={inputClase(false)}
          />
        </Campo>

        <Campo etiqueta="Nueva contraseña" htmlFor="cr-pass">
          <div className="relative">
            <input
              id="cr-pass"
              type={verPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setErrorForm('')
              }}
              autoComplete="new-password"
              className={`${inputClase(false)} pr-10`}
            />
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 transition-colors hover:text-slate-600"
            >
              {verPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Campo>
      </form>
    </Modal>
  )
}
