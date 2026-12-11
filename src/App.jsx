import { useState } from 'react'
import api, { mensajeError } from './api'
import RRHH from './rrhh/RRHH'

export default function App() {
  const [estado, setEstado] = useState(null)

  const probar = async () => {
    try {
      const { data } = await api.get('/api/ping')
      setEstado({ ok: true, data })
    } catch (e) {
      setEstado({ ok: false, data: mensajeError(e) })
    }
  }

  if (window.location.pathname === '/rrhh') {
  return <RRHH />
}
  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>ERP</h1>
      <p>Backend: <code>{import.meta.env.VITE_API_URL}</code></p>
      <button onClick={probar}>Probar conexión</button>
      {estado && (
        <pre style={{ color: estado.ok ? 'green' : 'crimson' }}>
          {JSON.stringify(estado.data, null, 2)}
        </pre>
      )}
    </div>
  )
}
