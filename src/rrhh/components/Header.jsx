export default function Header({ titulo, usuario }) {
  const iniciales = usuario.nombre
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
      <div>
        <p className="text-xs text-slate-500">Módulo de Recursos Humanos</p>
        <h1 className="text-lg font-bold leading-tight text-slate-900">{titulo}</h1>
      </div>

      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
        {iniciales}
      </div>
    </header>
  )
}
