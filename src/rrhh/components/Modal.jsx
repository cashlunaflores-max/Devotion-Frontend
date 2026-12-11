import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Ventana centrada con aparición suave. "bloqueado" evita cerrarla mientras se guarda.
export default function Modal({ titulo, onCerrar, bloqueado = false, footer, children }) {
  const [mostrar, setMostrar] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setMostrar(true))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && !bloqueado && onCerrar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [bloqueado, onCerrar])

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        onClick={() => !bloqueado && onCerrar()}
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-200 ${
          mostrar ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`relative w-full max-w-md rounded-xl bg-white shadow-xl transition duration-200 ${
          mostrar ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="text-lg font-bold text-slate-900">{titulo}</h2>
          <button
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar ventana"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-4">{children}</div>
        {footer && <div className="px-6 pb-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
