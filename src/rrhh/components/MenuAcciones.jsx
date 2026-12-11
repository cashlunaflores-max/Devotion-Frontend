import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical, Eye, Pencil, KeyRound, Trash2 } from 'lucide-react'

const OPCIONES = [
  { id: 'detalle', texto: 'Ver detalle', Icono: Eye },
  { id: 'editar', texto: 'Editar', Icono: Pencil },
  { id: 'credenciales', texto: 'Cambiar credenciales', Icono: KeyRound },
  { id: 'baja', texto: 'Dar de baja', Icono: Trash2, peligro: true },
]

const ANCHO = 208
const ALTO = 176

// El menú se dibuja fuera de la tabla (portal) para que ninguna celda lo tape ni lo recorte.
export default function MenuAcciones({ onElegir, inactivo = false }) {
  const [pos, setPos] = useState(null)
  const boton = useRef(null)
  const menu = useRef(null)

  const cerrar = () => setPos(null)

  useEffect(() => {
    if (!pos) return undefined
    const fuera = (e) => {
      if (!menu.current?.contains(e.target) && !boton.current?.contains(e.target)) cerrar()
    }
    const esc = (e) => e.key === 'Escape' && cerrar()
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    window.addEventListener('scroll', cerrar, true)
    window.addEventListener('resize', cerrar)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', esc)
      window.removeEventListener('scroll', cerrar, true)
      window.removeEventListener('resize', cerrar)
    }
  }, [pos])

  const alternar = () => {
    if (pos) return cerrar()
    const r = boton.current.getBoundingClientRect()
    const cabeAbajo = r.bottom + 4 + ALTO <= window.innerHeight
    setPos({
      top: cabeAbajo ? r.bottom + 4 : r.top - 4 - ALTO,
      left: Math.max(8, r.right - ANCHO),
    })
  }

  // Un usuario inactivo ya está dado de baja, así que no se muestra esa opción.
  const opciones = OPCIONES.filter((o) => !(inactivo && o.id === 'baja'))

  return (
    <>
      <button
        ref={boton}
        onClick={alternar}
        aria-label="Acciones"
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {pos &&
        createPortal(
        <div
          ref={menu}
          style={{ position: 'fixed', top: pos.top, left: pos.left, width: ANCHO }}
          className="z-50 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {opciones.map(({ id, texto, Icono, peligro }) => (
            <button
              key={id}
              onClick={() => {
                cerrar()
                onElegir(id)
              }}
              className={`flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50 ${
                peligro ? 'text-red-600' : 'text-slate-700'
              }`}
            >
              <Icono className="h-4 w-4" />
              {texto}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
