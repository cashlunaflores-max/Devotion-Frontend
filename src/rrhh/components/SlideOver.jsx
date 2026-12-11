import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Panel que entra desde la derecha. "bloqueado" evita cerrarlo mientras se guarda.
export default function SlideOver({ titulo, onCerrar, bloqueado = false, footer, children }) {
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
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={titulo}>
      <div
        onClick={() => !bloqueado && onCerrar()}
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 ${
          mostrar ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`relative flex h-full w-full max-w-[500px] flex-col bg-white shadow-xl transition-transform duration-300 ${
          mostrar ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold text-slate-900">{titulo}</h2>
          <button
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar panel"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && <div className="border-t border-slate-200 bg-white px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
