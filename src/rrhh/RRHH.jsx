import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import TablaUsuarios from './usuarios/TablaUsuarios'
import TablaRoles from './roles/TablaRoles'
import TablaSedes from './sedes/TablaSedes'

const PESTANAS = {
  usuarios: { titulo: 'Gestión de Usuarios' },
  roles: { titulo: 'Gestión de Roles' },
  sedes: { titulo: 'Gestión de Sedes' },
}

// Usuario de ejemplo. Cuando exista el login, saldrá del token o del backend.
const USUARIO_ACTUAL = { nombre: 'Ana Rojas', rol: 'Jefa RRHH' }

export default function RRHH() {
  const [pestana, setPestana] = useState('usuarios')
  const actual = PESTANAS[pestana]

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar pestana={pestana} onCambiar={setPestana} usuario={USUARIO_ACTUAL} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header titulo={actual.titulo} usuario={USUARIO_ACTUAL} />

        <main className="flex-1 overflow-y-auto p-6">
          {pestana === 'usuarios' && <TablaUsuarios />}
          {pestana === 'roles' && <TablaRoles />}
          {pestana === 'sedes' && <TablaSedes />}
        </main>
      </div>
    </div>
  )
}