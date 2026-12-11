import api from '../../api'

export async function listarUsuarios({ idRol = '', idSede = '', incluirInactivos = false } = {}) {
  const params = {}
  if (idRol !== '') params.id_rol = Number(idRol)
  if (idSede !== '') params.id_sede = Number(idSede)
  if (incluirInactivos) params.incluir_inactivos = true

  const { data } = await api.get('/api/usuarios', { params })
  return data
}

export async function obtenerUsuario(id) {
  const { data } = await api.get(`/api/usuarios/${id}`)
  return data
}

export async function crearUsuario(d) {
  const payload = {
    nombre: d.nombre.trim(),
    apellido: d.apellido.trim(),
    correo: d.correo.trim(),
    telefono: d.telefono.trim(),
    id_rol: Number(d.id_rol),
  }
  if (d.id_sede !== '' && d.id_sede != null) {
    payload.id_sede = Number(d.id_sede)
  }

  const { data } = await api.post('/api/usuarios', payload)
  return data
}

export async function actualizarUsuario(id, d) {
  const payload = {
    nombre: d.nombre.trim(),
    apellido: d.apellido.trim(),
    correo: d.correo.trim(),
    telefono: d.telefono.trim(),
    id_rol: Number(d.id_rol),
  }

  if (d.quitar_sede) {
    payload.quitar_sede = true
  } else if (d.id_sede !== '' && d.id_sede != null) {
    payload.id_sede = Number(d.id_sede)
  }

  const { data } = await api.put(`/api/usuarios/${id}`, payload)
  return data
}

export async function cambiarCredenciales(id, { user_name = '', password = '' }) {
  const payload = {}
  if (user_name.trim()) payload.user_name = user_name.trim()
  if (password.trim()) payload.password = password.trim()

  const { data } = await api.put(`/api/usuarios/${id}/credenciales`, payload)
  return data
}

export async function darDeBaja(id) {
  const { data } = await api.delete(`/api/usuarios/${id}`)
  return data
}

export async function listarRoles({ incluirInactivos = false } = {}) {
  const params = {}
  if (incluirInactivos) params.incluir_inactivos = true

  const { data } = await api.get('/api/roles', { params })
  return data
}

export async function crearRol({ nombre_rol }) {
  const { data } = await api.post('/api/roles', {
    nombre_rol: nombre_rol.trim(),
  })
  return data
}

export async function listarSedes({ tipo = '', incluirInactivos = false } = {}) {
  const params = {}
  if (tipo !== '') params.tipo = tipo
  if (incluirInactivos) params.incluir_inactivos = true

  const { data } = await api.get('/api/sedes', { params })
  return data
}

export async function crearSede({ nombre_sede, tipo }) {
  const { data } = await api.post('/api/sedes', {
    nombre_sede: nombre_sede.trim(),
    tipo,
  })
  return data
}