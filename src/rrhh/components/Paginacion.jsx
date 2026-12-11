import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'

const OPCIONES = [15, 25, 50, 100]

// Devuelve algo como [1, '...', 4, 5, 6, '...', 10]
function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  let ini = Math.max(2, actual - 1)
  let fin = Math.min(total - 1, actual + 1)
  if (actual <= 3) fin = Math.min(total - 1, 4)
  if (actual >= total - 2) ini = Math.max(2, total - 3)
  const res = [1]
  if (ini > 2) res.push('...')
  for (let p = ini; p <= fin; p++) res.push(p)
  if (fin < total - 1) res.push('...')
  res.push(total)
  return res
}

const BOTON =
  'flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm transition-colors'

export default function Paginacion({ total, pagina, porPagina, onPagina, onPorPagina, etiqueta }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1
  const hasta = Math.min(pagina * porPagina, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
      <p className="text-sm text-slate-500">
        Mostrando {desde} al {hasta} de {total} {etiqueta}
      </p>

      <label className="relative flex items-center text-sm text-slate-600">
        <select
          value={porPagina}
          onChange={(e) => onPorPagina(Number(e.target.value))}
          className="cursor-pointer appearance-none bg-transparent pr-5 outline-none"
        >
          {OPCIONES.map((n) => (
            <option key={n} value={n}>
              {n} por página
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-slate-400" />
      </label>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPagina(pagina - 1)}
          disabled={pagina <= 1}
          className={`${BOTON} gap-1 border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>

        {paginasVisibles(pagina, totalPaginas).map((p, i) =>
          p === '...' ? (
            <span key={`p${i}`} className="px-2 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPagina(p)}
              className={`${BOTON} ${
                p === pagina
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          onClick={() => onPagina(pagina + 1)}
          disabled={pagina >= totalPaginas}
          className={`${BOTON} gap-1 border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Siguiente <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
