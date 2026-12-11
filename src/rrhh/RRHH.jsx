import './rrhh.css'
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

export default function RRHH({ usuario, onSalir }) {
  const [pestana, setPestana] = useState('usuarios')
  const actual = PESTANAS[pestana]

  const usuarioActual = usuario
    ? {
        ...usuario,
        nombre: `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.trim() || usuario.user_name,
        rol: usuario.nombre_rol ?? 'Jefe de recursos humanos',
      }
    : { nombre: 'Ana Rojas', rol: 'Jefa RRHH' }

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar
        pestana={pestana}
        onCambiar={setPestana}
        usuario={usuarioActual}
        onSalir={onSalir}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header titulo={actual.titulo} usuario={usuarioActual} onSalir={onSalir} />

        <main className="flex-1 overflow-y-auto p-6">
          {pestana === 'usuarios' && <TablaUsuarios />}
          {pestana === 'roles' && <TablaRoles />}
          {pestana === 'sedes' && <TablaSedes />}
        </main>
      </div>
    </div>
  )
}