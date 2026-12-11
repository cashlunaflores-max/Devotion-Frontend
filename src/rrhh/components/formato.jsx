// Se arma desde el texto para evitar el corrimiento de un día por la zona horaria.
export const formatearFecha = (f) => {
  if (!f) return '-'
  const [a, m, d] = String(f).slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function Insignia({ activo }) {
  return activo ? (
    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
      Activo
    </span>
  ) : (
    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
      Inactivo
    </span>
  )
}
