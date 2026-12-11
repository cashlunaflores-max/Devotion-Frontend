import { Loader2 } from 'lucide-react'

export function BotonPrimario({
  cargando = false,
  peligro = false,
  textoCargando = 'Guardando...',
  children,
  ...props
}) {
  return (
    <button
      {...props}
      disabled={cargando || props.disabled}
      className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium text-white transition-all disabled:cursor-not-allowed disabled:opacity-70 ${
        peligro ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
      }`}
    >
      {cargando && <Loader2 className="h-4 w-4 animate-spin" />}
      {cargando ? textoCargando : children}
    </button>
  )
}

export function BotonSecundario({ children, ...props }) {
  return (
    <button
      {...props}
      className="flex h-10 cursor-pointer items-center justify-center rounded-lg bg-slate-100 px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  )
}
