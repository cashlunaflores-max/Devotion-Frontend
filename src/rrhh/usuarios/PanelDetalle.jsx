import { useEffect, useState } from 'react'
import { mensajeError } from '../../api'
import { obtenerUsuario } from '../services/usuariosService'
import { formatearFecha, Insignia } from '../components/formato'
import SlideOver from '../components/SlideOver'
import { BotonSecundario } from '../components/Boton'

export default function PanelDetalle({ usuario, onCerrar }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    obtenerUsuario(usuario.id_usuario)
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(mensajeError(e)))
    return () => {
      vigente = false
    }
  }, [usuario.id_usuario])

  const filas = datos
    ? [
        ['ID', datos.id_usuario],
        ['Nombre', datos.nombre],
        ['Apellido', datos.apellido],
        ['Correo', datos.correo],
        ['Teléfono', datos.telefono || '-'],
        ['Fecha de ingreso', formatearFecha(datos.fecha_ingreso)],
        ['Rol', datos.nombre_rol],
        ['Sede', datos.nombre_sede || '-'],
        ['Estado', <Insignia key="e" activo={datos.activo} />],
        ['User name', datos.user_name],
      ]
    : []

  return (
    <SlideOver
      titulo="Detalle del usuario"
      onCerrar={onCerrar}
      footer={
        <div className="flex justify-end">
          <BotonSecundario onClick={onCerrar}>Cerrar</BotonSecundario>
        </div>
      }
    >
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!datos && !error && (
        <div className="space-y-5">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="mb-2 h-3 w-24 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-56 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {datos && (
        <dl className="space-y-5">
          {filas.map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">{etiqueta}</dt>
              <dd className="mt-1 text-sm text-slate-900">{valor}</dd>
            </div>
          ))}
        </dl>
      )}
    </SlideOver>
  )
}
