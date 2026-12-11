import { Zap, Users, ShieldCheck, Building2, LogOut } from 'lucide-react'

const ITEMS = [
  { id: 'usuarios', texto: 'Usuarios', Icono: Users },
  { id: 'roles', texto: 'Roles', Icono: ShieldCheck },
  { id: 'sedes', texto: 'Sedes', Icono: Building2 },
]

export default function Sidebar({ pestana, onCambiar, usuario }) {
  return (
    <aside className="flex w-[260px] shrink-0 flex-col bg-slate-900">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 px-6">
        <Zap className="h-6 w-6 text-blue-500" />
        <span className="text-xl font-extrabold text-white">Devotion</span>
      </div>

      {/* Menú */}
      <nav className="mt-4 flex-1 space-y-1 px-3">
        {ITEMS.map(({ id, texto, Icono }) => {
          const activo = pestana === id
          return (
            <button
              key={id}
              onClick={() => onCambiar(id)}
              className={`relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                activo
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              {activo && (
                <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r bg-blue-500" />
              )}
              <Icono className="h-5 w-5" strokeWidth={1.75} />
              {texto}
            </button>
          )
        })}
      </nav>

      {/* Usuario y salir */}
      <div className="border-t border-slate-700 p-4">
        <p className="text-sm font-semibold text-white">{usuario.nombre}</p>
        <p className="text-xs text-slate-400">{usuario.rol}</p>
        <button
          className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-red-400 transition-colors hover:text-red-300"
          onClick={() => {
            /* Pendiente: cerrar sesión cuando exista el login */
          }}
        >
          <LogOut className="h-4 w-4" />
          Salir
        </button>
      </div>
    </aside>
  )
}
