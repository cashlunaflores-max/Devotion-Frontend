// Pruebas de los endpoints del backend Devotion (ES Modules). SOLO usan endpoints HTTP.
//
// Datos que YA deben estar en la base (los carga el equipo, estas pruebas NO los crean):
//   Estados de item : 1 Disponible, 2 Reservado, 3 En Transito, 4 Vendido, 5 Bloqueado, 6 Baja
//   Roles           : 1 Encargado de Almacen, 2 Vendedor, 3 Manager, 4 Jefe de recursos humanos, 5 Auditor general, 6 Analista Power BI
//   Monedas         : 1 USD, 2 BOB, 3 CNY
//   Sedes           : 1 Zofri (Almacen), 2 La Comercio (Tienda), 3 Equipetrol (Tienda)
//   Usuario         : un trabajador de apellido Rodriguez con rol de recursos humanos
//
// Todo lo demas (usuarios de prueba, productos, compra, traslado, venta, reclamos...) lo crean las pruebas
// llamando a los endpoints. Cada corrida usa un sufijo propio, asi que se pueden repetir sin chocar.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import api from '../lib/api.js'

// ---------- utilidades ----------
const R = Date.now().toString(36).slice(-6) // sufijo unico de esta corrida
const tel = (n) => '7' + String((Date.now() + n) % 1e7).padStart(7, '0') // telefono unico (max 12)
const hoy = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD (hora local)
const S = {} // estado compartido entre pasos
const norm = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Verifica el codigo HTTP y devuelve el cuerpo. */
function ok(res, status = 200) {
  const esperados = [].concat(status)
  assert.ok(esperados.includes(res.status), `HTTP ${res.status} (esperado ${esperados}) -> ${JSON.stringify(res.body)}`)
  return res.body
}
const esArreglo = (b) => {
  assert.ok(Array.isArray(b), 'se esperaba un arreglo: ' + JSON.stringify(b))
  return b
}
const num = (x) => Number(x)

/** Busca una fila que debe existir ya en la base. */
function existente(lista, pred, descripcion) {
  const fila = lista.find(pred)
  assert.ok(fila, 'Falta en la base de datos: ' + descripcion)
  return fila
}

/** Los p_crear_* no devuelven id: se crea y luego se busca en el listado. */
async function crearYBuscar(rutaLista, buscar, rutaCrear, cuerpo) {
  ok(await api.post(rutaCrear, cuerpo), 201)
  const fila = esArreglo(ok(await api.get(rutaLista))).find(buscar)
  assert.ok(fila, 'no aparece en ' + rutaLista + ' despues de crearlo')
  return fila
}

async function crearUsuario(tag, idRol, idSede, n) {
  const correo = `${tag}.${R}@test.com`
  ok(await api.post('/api/usuarios', { nombre: 'Test', apellido: tag + R, correo, telefono: tel(n), id_rol: idRol, id_sede: idSede }), 201)
  const u = esArreglo(ok(await api.get('/api/usuarios'))).find((x) => x.correo === correo)
  assert.ok(u, 'usuario no encontrado: ' + correo)
  return u
}

async function crearPedido(idProveedor, idMoneda) {
  const b = ok(await api.post('/api/compras', { id_proveedor: idProveedor, id_moneda: idMoneda }), 201)
  assert.ok(b.id_compra)
  return b.id_compra
}

// =====================================================================
describe('0. Sistema y estados de item', () => {
  it('GET /api/ping responde y muestra la base de datos', async () => {
    const b = ok(await api.get('/api/ping'))
    assert.equal(typeof b, 'object', 'la respuesta no es JSON (si usas ngrok revisa la URL): ' + String(b).slice(0, 80))
    assert.equal(b.backend, 'ok')
    assert.ok(b.base_de_datos && b.postgres)
  })

  it('GET /api/test/db confirma la conexion a PostgreSQL', async () => {
    assert.match(String(ok(await api.get('/api/test/db'))), /PostgreSQL/)
  })

  it('GET /api/estados-item: 1 Disponible, 2 Reservado, 3 En Transito, 4 Vendido, 5 Bloqueado, 6 Baja', async () => {
    const est = esArreglo(ok(await api.get('/api/estados-item')))
    const esperado = ['disponible', 'reservado', 'en transito', 'vendido', 'bloqueado', 'baja']
    esperado.forEach((n, i) => {
      const e = est.find((x) => x.id_estado === i + 1)
      assert.ok(e && norm(e.nombre_estado) === n, `el estado ${i + 1} deberia ser "${n}"`)
    })
  })
})

// =====================================================================
describe('1. Datos base existentes: monedas, roles, sedes', () => {
  it('monedas 1 USD, 2 BOB, 3 CNY existen', async () => {
    const l = esArreglo(ok(await api.get('/api/monedas', { incluir_inactivas: true })))
    S.usd = existente(l, (m) => m.codigo_iso === 'USD', 'moneda USD')
    S.bob = existente(l, (m) => m.codigo_iso === 'BOB', 'moneda BOB')
    S.cny = existente(l, (m) => m.codigo_iso === 'CNY', 'moneda CNY')
  })

  it('POST /api/monedas rechaza una moneda repetida (400)', async () => {
    const r = await api.post('/api/monedas', { codigo_iso: 'USD', nombre_moneda: 'Dolar', simbolo: '$' })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })

  it('tipos de cambio: historial, tasa actual y rechazo de una tasa invalida', async () => {
    for (const [m, tasa] of [[S.usd, 1], [S.bob, 6.96], [S.cny, 7.2]]) {
      let hist = esArreglo(ok(await api.get(`/api/monedas/${m.id_moneda}/tipos-cambio`)))
      if (!hist.length) { // la moneda no tiene ninguna tasa: se registra una (por endpoint)
        ok(await api.post(`/api/monedas/${m.id_moneda}/tipos-cambio`, { tasa_respecto_usd: tasa, fecha: hoy }), 201)
        hist = esArreglo(ok(await api.get(`/api/monedas/${m.id_moneda}/tipos-cambio`)))
      }
      assert.ok(hist.length >= 1)
      assert.ok(num(ok(await api.get(`/api/monedas/${m.id_moneda}/tasa-actual`)).tasa_respecto_usd) > 0)
    }
    const r = await api.post(`/api/monedas/${S.cny.id_moneda}/tipos-cambio`, { tasa_respecto_usd: -1, fecha: hoy })
    assert.equal(r.status, 400)
  })

  it('roles 1 a 6 existen (Encargado de Almacen, Vendedor, Manager, RRHH, Auditor, Power BI)', async () => {
    const l = esArreglo(ok(await api.get('/api/roles', { incluir_inactivos: true })))
    S.rolAlm = existente(l, (r) => norm(r.nombre_rol).includes('almacen'), 'rol Encargado de Almacen')
    S.rolVen = existente(l, (r) => norm(r.nombre_rol) === 'vendedor', 'rol Vendedor')
    S.rolMan = existente(l, (r) => norm(r.nombre_rol) === 'manager', 'rol Manager')
    S.rolRrhh = existente(l, (r) => norm(r.nombre_rol).includes('recursos humanos'), 'rol Jefe de recursos humanos')
    existente(l, (r) => norm(r.nombre_rol).includes('auditor'), 'rol Auditor general')
    existente(l, (r) => norm(r.nombre_rol).includes('power bi'), 'rol Analista Power BI')
  })

  it('POST /api/roles rechaza un rol repetido (400)', async () => {
    const r = await api.post('/api/roles', { nombre_rol: S.rolMan.nombre_rol })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })

  it('sedes: 1 Zofri (Almacen), 2 La Comercio y 3 Equipetrol (Tiendas)', async () => {
    const l = esArreglo(ok(await api.get('/api/sedes', { incluir_inactivos: true })))
    S.sedeAlm = existente(l, (s) => norm(s.nombre_sede).includes('zofri'), 'sede Zofri')
    S.sedeTie = existente(l, (s) => norm(s.nombre_sede).includes('comercio'), 'sede La Comercio')
    S.sedeTie2 = existente(l, (s) => norm(s.nombre_sede).includes('equipetrol'), 'sede Equipetrol')
    assert.equal(norm(S.sedeAlm.tipo), 'almacen')
    assert.equal(norm(S.sedeTie.tipo), 'tienda')
    assert.equal(norm(S.sedeTie2.tipo), 'tienda')

    const tiendas = esArreglo(ok(await api.get('/api/sedes', { tipo: 'Tienda' }))).map((s) => s.id_sede)
    assert.ok(tiendas.includes(S.sedeTie.id_sede) && tiendas.includes(S.sedeTie2.id_sede))
    assert.ok(!tiendas.includes(S.sedeAlm.id_sede))
  })

  it('POST /api/sedes rechaza una sede repetida o con tipo invalido (400)', async () => {
    const r = await api.post('/api/sedes', { nombre_sede: S.sedeAlm.nombre_sede, tipo: 'Invalido' })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })
})

// =====================================================================
describe('2. Usuarios y acceso', () => {
  it('el trabajador Rodriguez de RRHH existe (listar, filtrar y obtener por id)', async () => {
    const l = esArreglo(ok(await api.get('/api/usuarios', { id_rol: S.rolRrhh.id_rol })))
    S.rrhh = existente(l, (u) => norm(u.apellido).includes('rodriguez'), 'usuario de apellido Rodriguez con rol de recursos humanos')
    const u = ok(await api.get(`/api/usuarios/${S.rrhh.id_usuario}`))
    assert.equal(u.id_usuario, S.rrhh.id_usuario)
    assert.ok(!('password' in u) && !('password_user' in u))
  })

  it('crea usuarios de prueba (almacen, vendedor, manager sin sede) y hace login', async () => {
    S.uAlm = await crearUsuario('alm', S.rolAlm.id_rol, S.sedeAlm.id_sede, 1)
    S.uVen = await crearUsuario('ven', S.rolVen.id_rol, S.sedeTie.id_sede, 2)
    S.uMan = await crearUsuario('man', S.rolMan.id_rol, undefined, 3)
    const l = ok(await api.post('/api/auth/login', { user_name: S.uAlm.user_name, password: S.uAlm.user_name }))
    assert.equal(l.id_usuario, S.uAlm.id_usuario)
    assert.equal(l.id_rol, S.rolAlm.id_rol)
    assert.equal(l.id_sede, S.sedeAlm.id_sede)
    assert.ok(!('password' in l) && !('password_user' in l))
    const m = ok(await api.post('/api/auth/login', { user_name: S.uMan.user_name, password: S.uMan.user_name }))
    assert.equal(m.id_sede, null)
  })

  it('login con clave incorrecta devuelve 401', async () => {
    const r = await api.post('/api/auth/login', { user_name: S.uAlm.user_name, password: 'mala' })
    assert.equal(r.status, 401)
    assert.ok(r.body.error)
  })

  it('lista usuarios con filtros y orden', async () => {
    const porSede = esArreglo(ok(await api.get('/api/usuarios', { id_sede: S.sedeTie.id_sede, id_rol: S.rolVen.id_rol })))
    assert.ok(porSede.some((u) => u.id_usuario === S.uVen.id_usuario))
    assert.ok(porSede.every((u) => u.id_sede === S.sedeTie.id_sede))
    esArreglo(ok(await api.get('/api/usuarios', { orden: 'nombre', incluir_inactivos: false })))
    assert.equal(ok(await api.get(`/api/usuarios/${S.uVen.id_usuario}`)).correo, S.uVen.correo)
  })

  it('edita, cambia credenciales, da de baja y rechaza duplicados (solo con un usuario temporal)', async () => {
    const t = await crearUsuario('tmp', S.rolVen.id_rol, S.sedeTie.id_sede, 4)
    const nuevoTel = tel(50)
    ok(await api.put(`/api/usuarios/${t.id_usuario}`, { telefono: nuevoTel }))
    assert.equal(ok(await api.get(`/api/usuarios/${t.id_usuario}`)).telefono, nuevoTel)
    ok(await api.put(`/api/usuarios/${t.id_usuario}`, { quitar_sede: true }))
    assert.equal(ok(await api.get(`/api/usuarios/${t.id_usuario}`)).id_sede, null)

    assert.equal((await api.put(`/api/usuarios/${t.id_usuario}`, {})).status, 400) // sin datos
    assert.equal((await api.put(`/api/usuarios/${t.id_usuario}`, { correo: S.uVen.correo })).status, 400) // correo repetido

    const nuevoUser = `tmp.nuevo.${R}`
    ok(await api.put(`/api/usuarios/${t.id_usuario}/credenciales`, { user_name: nuevoUser, password: 'miClave1' }))
    ok(await api.post('/api/auth/login', { user_name: nuevoUser, password: 'miClave1' }))

    ok(await api.del(`/api/usuarios/${t.id_usuario}`))
    assert.equal((await api.post('/api/auth/login', { user_name: nuevoUser, password: 'miClave1' })).status, 401)
    assert.equal((await api.del(`/api/usuarios/${t.id_usuario}`)).status, 400) // ya inactivo
    assert.ok(!esArreglo(ok(await api.get('/api/usuarios'))).some((u) => u.id_usuario === t.id_usuario))
    assert.ok(esArreglo(ok(await api.get('/api/usuarios', { incluir_inactivos: true }))).some((u) => u.id_usuario === t.id_usuario))
  })
})

// =====================================================================
describe('3. Catalogo: categorias, marcas, productos, proveedores, agentes', () => {
  it('crea y lista categorias y marcas', async () => {
    S.cat = await crearYBuscar('/api/categorias', (c) => c.nombre_categoria === 'Celulares Test ' + R, '/api/categorias',
      { nombre_categoria: 'Celulares Test ' + R, porcentaje_margen_ganancia: 0.3, gravamen_arancelario: 0.1 })
    S.marca = await crearYBuscar('/api/marcas', (m) => m.marca === 'Marca ' + R, '/api/marcas', { marca: 'Marca ' + R })
    esArreglo(ok(await api.get('/api/categorias', { incluir_inactivas: true })))
    esArreglo(ok(await api.get('/api/marcas', { incluir_inactivas: true })))
  })

  it('crea productos y los consulta (listar, buscar, existe, id-por-nombre, por id)', async () => {
    S.nomA = 'Phone A ' + R
    S.nomB = 'Phone B ' + R
    for (const [k, nombre] of [['pA', S.nomA], ['pB', S.nomB]]) {
      const b = ok(await api.post('/api/productos', { nombre_producto: nombre, descripcion: 'Producto de prueba', id_categoria: S.cat.id_categoria, id_marca: S.marca.id_marca }), 201)
      S[k] = b.id_producto
      assert.ok(S[k])
    }
    const lista = esArreglo(ok(await api.get('/api/productos', { id_categoria: S.cat.id_categoria, id_marca: S.marca.id_marca, buscar: ('phone a ' + R).toUpperCase() })))
    assert.equal(lista.length, 1)
    assert.equal(lista[0].id_producto, S.pA)
    esArreglo(ok(await api.get('/api/productos', { incluir_inactivos: true })))
    assert.equal(ok(await api.get('/api/productos/existe', { nombre: S.nomA })).existe, true)
    assert.equal(ok(await api.get('/api/productos/existe', { nombre: 'No existe ' + R })).existe, false)
    assert.equal(ok(await api.get('/api/productos/id-por-nombre', { nombre: S.nomB })).id_producto, S.pB)
    assert.equal(ok(await api.get(`/api/productos/${S.pA}`)).nombre_producto, S.nomA)
  })

  it('crea y lista proveedores y agentes logisticos', async () => {
    S.prov = await crearYBuscar('/api/proveedores', (p) => p.nombre_proveedor === 'Proveedor ' + R, '/api/proveedores', { nombre_proveedor: 'Proveedor ' + R, telefono: tel(10), correo: `prov.${R}@test.com` })
    S.agente = await crearYBuscar('/api/agentes', (a) => a.nombre_agente === 'Agente ' + R, '/api/agentes', { nombre_agente: 'Agente ' + R, telefono: tel(11), correo: `agente.${R}@test.com` })
    esArreglo(ok(await api.get('/api/proveedores', { incluir_inactivos: true })))
    esArreglo(ok(await api.get('/api/agentes', { incluir_inactivos: true })))
  })
})

// =====================================================================
describe('4. Compras: pedido, detalles, datos fisicos, aprobar, abortar, limpiar', () => {
  it('crea un pedido en CNY, agrega detalles, registra datos fisicos y lo aprueba', async () => {
    S.compra = await crearPedido(S.prov.id_proveedor, S.cny.id_moneda)
    ok(await api.post(`/api/compras/${S.compra}/detalles`, { id_producto: S.pA, cantidad: 4, precio_unitario_origen: 700 }), 201)
    ok(await api.post(`/api/compras/${S.compra}/detalles`, { id_producto: S.pB, cantidad: 3, precio_unitario_origen: 500 }), 201)
    assert.equal(ok(await api.get(`/api/compras/${S.compra}/tiene-detalles`)).tiene_detalles, true)

    const det = esArreglo(ok(await api.get(`/api/compras/${S.compra}/detalles`)))
    assert.equal(det.length, 2)
    const dA = det.find((d) => d.id_producto === S.pA)
    const dB = det.find((d) => d.id_producto === S.pB)
    ok(await api.put(`/api/compras/detalles/${dA.id_detalle_compra}/datos-fisicos`, { nr_cajas: 2, volumen_caja_m3: 0.5, peso_neto_kg: 10, peso_bruto_kg: 12 }))
    ok(await api.put(`/api/compras/detalles/${dB.id_detalle_compra}/datos-fisicos`, { nr_cajas: 1, volumen_caja_m3: 0.5, peso_neto_kg: 5, peso_bruto_kg: 6 }))

    ok(await api.post(`/api/compras/${S.compra}/aprobar`, {
      id_agente: S.agente.id_agente, factura_comercial: 'FAC-' + R, id_moneda: S.cny.id_moneda,
      costo_flete_maritimo: 1000, volumen_total_conteiner_m3: 10, honorarios: 200, peso_neto_total: 15, peso_bruto_total: 18,
    }))
    assert.equal(norm(ok(await api.get(`/api/compras/${S.compra}`)).estado_del_pedido), 'por llegar')
  })

  it('lista pedidos con filtros', async () => {
    const l = esArreglo(ok(await api.get('/api/compras', { estado: 'por llegar', id_proveedor: S.prov.id_proveedor })))
    assert.ok(l.some((c) => c.id_compra === S.compra))
  })

  it('no deja aprobar dos veces el mismo pedido (400)', async () => {
    const r = await api.post(`/api/compras/${S.compra}/aprobar`, { id_agente: S.agente.id_agente, factura_comercial: 'FAC2-' + R, id_moneda: S.cny.id_moneda, costo_flete_maritimo: 1, volumen_total_conteiner_m3: 10, honorarios: 1 })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })

  it('abortar un pedido y no poder abortarlo de nuevo', async () => {
    const id = await crearPedido(S.prov.id_proveedor, S.cny.id_moneda)
    ok(await api.post(`/api/compras/${id}/detalles`, { id_producto: S.pA, cantidad: 1, precio_unitario_origen: 100 }), 201)
    ok(await api.post(`/api/compras/${id}/abortar`))
    assert.equal(norm(ok(await api.get(`/api/compras/${id}`)).estado_del_pedido), 'abortado')
    assert.equal((await api.post(`/api/compras/${id}/abortar`)).status, 400)
  })

  it('cerrar-o-limpiar borra un pedido sin detalles', async () => {
    const id = await crearPedido(S.prov.id_proveedor, S.cny.id_moneda)
    assert.equal(ok(await api.get(`/api/compras/${id}/tiene-detalles`)).tiene_detalles, false)
    ok(await api.post(`/api/compras/${id}/cerrar-o-limpiar`))
    assert.equal((await api.get(`/api/compras/${id}`)).status, 404)
  })
})

// =====================================================================
describe('5. Recepcion en almacen (Zofri), items y reclamo automatico', () => {
  it('inicia la recepcion y registra los productos (una unidad llega danada)', async () => {
    S.idsA = [1, 2, 3, 4].map((i) => `A${R}-${i}`) // la 4 llega danada
    S.idsB = [1, 2, 3].map((i) => `B${R}-${i}`)
    S.recAlm = ok(await api.post('/api/recepciones/almacen', { id_compra: S.compra, id_sede: S.sedeAlm.id_sede, id_usuario: S.uAlm.id_usuario }), 201).id_recepcion
    assert.ok(S.recAlm)
    ok(await api.post(`/api/recepciones/${S.recAlm}/almacen/productos`, { id_producto: S.pA, identificadores: S.idsA, danados: [false, false, false, true], observacion: 'Una unidad con pantalla rota' }), 201)
    ok(await api.post(`/api/recepciones/${S.recAlm}/almacen/productos`, { id_producto: S.pB, identificadores: S.idsB, danados: [false, false, false] }), 201)
  })

  it('consulta la recepcion (listar, por id, detalles) y el pedido queda Completado', async () => {
    assert.equal(ok(await api.get(`/api/recepciones/${S.recAlm}`)).id_compra, S.compra)
    assert.ok(esArreglo(ok(await api.get('/api/recepciones', { id_sede: S.sedeAlm.id_sede }))).some((x) => x.id_recepcion === S.recAlm))
    esArreglo(ok(await api.get('/api/recepciones', { estado: 'Completo' })))
    assert.ok(esArreglo(ok(await api.get(`/api/recepciones/${S.recAlm}/detalles`))).length >= 2)
    assert.equal(norm(ok(await api.get(`/api/compras/${S.compra}`)).estado_del_pedido), 'completado')
  })

  it('crea los items: 6 Disponibles y 1 Bloqueado (danado)', async () => {
    assert.equal(esArreglo(ok(await api.get('/api/items', { id_compra: S.compra }))).length, 7)
    assert.equal(esArreglo(ok(await api.get('/api/items', { id_compra: S.compra, estado: 'Disponible' }))).length, 6)
    const bloq = esArreglo(ok(await api.get('/api/items', { id_compra: S.compra, estado: 'Bloqueado' })))
    assert.deepEqual(bloq.map((i) => i.id_item), [S.idsA[3]])
  })

  it('filtra y pagina items, y obtiene uno por codigo', async () => {
    const pag = esArreglo(ok(await api.get('/api/items', { id_sede: S.sedeAlm.id_sede, id_producto: S.pA, limite: 2, desplazamiento: 1 })))
    assert.ok(pag.length <= 2)
    assert.equal(esArreglo(ok(await api.get('/api/items', { buscar: S.idsB[0] }))).length, 1)
    const it1 = ok(await api.get(`/api/items/${S.idsA[0]}`))
    assert.equal(norm(it1.nombre_estado), 'disponible')
    assert.equal(it1.id_sede, S.sedeAlm.id_sede)
  })

  it('registra items manualmente (con codigo propio y autogenerado)', async () => {
    const conCodigo = ok(await api.post('/api/items', { id_producto: S.pB, id_sede: S.sedeAlm.id_sede, id_compra: S.compra, identificador: `B${R}-X` }), 201)
    assert.equal(conCodigo.id_item, `B${R}-X`)
    const auto = ok(await api.post('/api/items', { id_producto: S.pB, id_sede: S.sedeAlm.id_sede, id_compra: S.compra, identificador: '' }), 201)
    assert.ok(auto.id_item)
    assert.equal(norm(ok(await api.get(`/api/items/${auto.id_item}`)).nombre_estado), 'disponible')
  })

  it('la recepcion genero un reclamo automatico por la unidad danada', async () => {
    const l = esArreglo(ok(await api.get('/api/reclamos', { id_recepcion: S.recAlm, id_producto: S.pA })))
    assert.ok(l.length >= 1, 'no se genero el reclamo automatico')
    S.reclamoAuto = l[0].id_reclamo
    assert.equal(ok(await api.get(`/api/reclamos/${S.reclamoAuto}`)).id_recepcion, S.recAlm)
  })
})

// =====================================================================
describe('6. Reclamos', () => {
  it('completa el detalle del reclamo automatico y avanza su estado con historial', async () => {
    ok(await api.put(`/api/reclamos/${S.reclamoAuto}/detalle`, { id_usuario: S.uAlm.id_usuario, entidad_reclamada: S.prov.nombre_proveedor, cantidad: 1, monto_reclamado_usd: 100, descripcion: 'Pantalla rota' }))
    ok(await api.post(`/api/reclamos/${S.reclamoAuto}/estado`, { id_usuario: S.uAlm.id_usuario, estado_nuevo: 'En Proceso', comentario: 'Se contacto al proveedor' }))
    ok(await api.post(`/api/reclamos/${S.reclamoAuto}/estado`, { id_usuario: S.uAlm.id_usuario, estado_nuevo: 'Completado', comentario: 'Reembolsado' }))
    const h = esArreglo(ok(await api.get(`/api/reclamos/${S.reclamoAuto}/historial`)))
    assert.ok(h.length >= 2)
    assert.equal(h[h.length - 1].estado_nuevo, 'Completado')
  })

  it('crea un reclamo manual, exige comentario y lo aborta', async () => {
    const id = ok(await api.post('/api/reclamos', { id_recepcion: S.recAlm, id_usuario: S.uAlm.id_usuario, id_producto: S.pB, tipo_fallo: 'Faltante', entidad_reclamada: S.prov.nombre_proveedor, cantidad: 1, monto_reclamado_usd: 50, descripcion: 'Falta una caja' }), 201).id_reclamo
    assert.ok(id)
    assert.equal((await api.post(`/api/reclamos/${id}/estado`, { id_usuario: S.uAlm.id_usuario, estado_nuevo: 'Abortado' })).status, 400) // sin comentario
    ok(await api.post(`/api/reclamos/${id}/estado`, { id_usuario: S.uAlm.id_usuario, estado_nuevo: 'Abortado', comentario: 'Era un error' }))
    assert.ok(esArreglo(ok(await api.get('/api/reclamos', { id_usuario: S.uAlm.id_usuario, id_producto: S.pB }))).some((r) => r.id_reclamo === id))
    assert.equal((await api.post('/api/reclamos', { id_recepcion: S.recAlm, id_usuario: S.uAlm.id_usuario, id_producto: S.pB, tipo_fallo: 'Faltante', entidad_reclamada: 'X', cantidad: 0 })).status, 400)
  })
})

// =====================================================================
describe('7. Traslado Zofri -> La Comercio, costos y recepcion en tienda', () => {
  it('crea el traslado almacen -> tienda', async () => {
    S.itemsTraslado = [...S.idsA.slice(0, 3), ...S.idsB.slice(0, 2)]
    S.mov = ok(await api.post('/api/traslados', { id_usuario: S.uAlm.id_usuario, id_sede_origen: S.sedeAlm.id_sede, id_sede_destino: S.sedeTie.id_sede, motivo_o_documento: 'TRASLADO-' + R, ids_item: S.itemsTraslado }), 201).id_movimiento
    assert.ok(S.mov)
    assert.equal(esArreglo(ok(await api.get(`/api/traslados/${S.mov}/items`))).length, 5)
    assert.equal(norm(ok(await api.get(`/api/items/${S.idsA[0]}`)).nombre_estado), 'en transito')
    assert.equal(ok(await api.get(`/api/traslados/${S.mov}`)).id_sede_destino, S.sedeTie.id_sede)
    assert.ok(esArreglo(ok(await api.get('/api/traslados', { id_sede_origen: S.sedeAlm.id_sede, id_sede_destino: S.sedeTie.id_sede }))).some((x) => x.id_movimiento === S.mov))
    esArreglo(ok(await api.get('/api/traslados', { id_sede_destino: S.sedeTie2.id_sede }))) // Equipetrol (puede estar vacio)
  })

  it('rechaza un traslado con sede de origen que no es almacen (400)', async () => {
    const r = await api.post('/api/traslados', { id_usuario: S.uAlm.id_usuario, id_sede_origen: S.sedeTie.id_sede, id_sede_destino: S.sedeAlm.id_sede, ids_item: [S.idsB[2]] })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })

  it('registra y consulta los costos del traslado', async () => {
    ok(await api.post(`/api/traslados/${S.mov}/costos`, { flete_terrestre_unitario: 3 }), 201)
    const c = ok(await api.get(`/api/traslados/${S.mov}/costos`))
    assert.equal(c.productos.length, 2)
    assert.ok(c.productos.every((p) => num(p.costo_producto_final_usd) > 0))
    assert.ok(c.logistica && c.logistica.id_movimiento === S.mov)
  })

  it('los precios sugeridos de La Comercio se generaron; el Manager fija el precio de venta', async () => {
    const precios = esArreglo(ok(await api.get('/api/precios', { id_sede: S.sedeTie.id_sede, id_producto: undefined })))
    for (const [id, venta] of [[S.pA, 180], [S.pB, 120]]) {
      const p = precios.find((x) => x.id_producto === id)
      assert.ok(p, 'sin precio sugerido para el producto ' + id)
      assert.ok(num(p.precio_recomendado_ultimo_registro_usd) > 0)
      ok(await api.put(`/api/precios/${p.id_precio_producto_sede}/venta`, { precio_venta_usd: venta, id_usuario: S.uMan.id_usuario }))
    }
    const a = esArreglo(ok(await api.get('/api/precios', { id_sede: S.sedeTie.id_sede, id_producto: S.pA, incluir_inactivos: true })))[0]
    assert.equal(num(a.precio_venta_usd), 180)
    esArreglo(ok(await api.get('/api/precios', { id_sede: S.sedeTie2.id_sede }))) // Equipetrol
  })

  it('configura el stock minimo (A = 2) para provocar la alerta de reabastecimiento mas adelante', async () => {
    ok(await api.put('/api/stock/minimo', { id_producto: S.pA, id_sede: S.sedeTie.id_sede, stock_minimo: 2 }))
    assert.equal((await api.put('/api/stock/minimo', { id_producto: S.pA, id_sede: S.sedeTie.id_sede, stock_minimo: -1 })).status, 400)
  })

  it('recibe el traslado en la tienda: items Disponibles y traslado Finalizado', async () => {
    S.recTie = ok(await api.post('/api/recepciones/tienda', { id_movimiento: S.mov, id_sede: S.sedeTie.id_sede, id_usuario: S.uVen.id_usuario }), 201).id_recepcion
    ok(await api.post(`/api/recepciones/${S.recTie}/tienda/productos`, { id_producto: S.pA, ids_item: S.idsA.slice(0, 3) }), 201)
    ok(await api.post(`/api/recepciones/${S.recTie}/tienda/productos`, { id_producto: S.pB, ids_item: S.idsB.slice(0, 2), danados: [false, false], observacion: 'Todo bien' }), 201)

    assert.equal(norm(ok(await api.get(`/api/traslados/${S.mov}`)).estado), 'finalizado')
    assert.ok(esArreglo(ok(await api.get('/api/traslados', { estado: 'Finalizado' }))).some((x) => x.id_movimiento === S.mov))
    assert.equal(esArreglo(ok(await api.get('/api/items', { id_sede: S.sedeTie.id_sede, estado: 'Disponible', id_compra: S.compra }))).length, 5)
    assert.ok(esArreglo(ok(await api.get('/api/recepciones', { tipo: 'Traslado', id_sede: S.sedeTie.id_sede }))).some((x) => x.id_recepcion === S.recTie))
    assert.ok(esArreglo(ok(await api.get(`/api/recepciones/${S.recTie}/detalles`))).length >= 2)
  })

  it('consulta el stock por sede', async () => {
    const st = esArreglo(ok(await api.get('/api/stock', { id_sede: S.sedeTie.id_sede, id_producto: S.pA })))
    assert.equal(st.length, 1)
    assert.equal(st[0].stock_disponible, 3)
    assert.equal(st[0].stock_minimo, 2)
    esArreglo(ok(await api.get('/api/stock', { id_sede: S.sedeTie2.id_sede }))) // Equipetrol
  })
})

// =====================================================================
describe('8. Clientes, reservas y ventas (La Comercio)', () => {
  it('crea y consulta clientes (listar, por id, descuento, socio preferencial)', async () => {
    S.nit = 'N' + R
    S.cliente = ok(await api.post('/api/clientes', { razon_social_o_nombre: ' Cliente Test ' + R + ' ', nit_ci: S.nit }), 201).id_cliente
    assert.ok(S.cliente)
    assert.equal((await api.post('/api/clientes', { razon_social_o_nombre: 'Otro', nit_ci: S.nit })).status, 400) // NIT repetido
    const l = esArreglo(ok(await api.get('/api/clientes', { nit_ci: S.nit })))
    assert.equal(l.length, 1)
    assert.equal(l[0].razon_social_o_nombre, 'Cliente Test ' + R) // sin espacios sobrantes
    assert.equal(num(l[0].gasto_mes_usd), 0)
    esArreglo(ok(await api.get('/api/clientes', { buscar: 'cliente test ' + R, incluir_inactivos: true })))
    assert.equal(ok(await api.get(`/api/clientes/${S.cliente}`)).nit_ci, S.nit)
    assert.ok('descuento' in ok(await api.get(`/api/clientes/${S.cliente}/descuento`, { subtotal_usd: 360, unidades: 2 })))
    assert.equal(typeof ok(await api.get(`/api/clientes/${S.cliente}/socio-preferencial`)).es_socio_preferencial, 'boolean')
  })

  it('calcula precio y subtotal de venta', async () => {
    assert.equal(num(ok(await api.get('/api/ventas/precio', { id_producto: S.pA, id_sede: S.sedeTie.id_sede })).precio_usd), 180)
    assert.ok(num(ok(await api.get('/api/ventas/precio', { id_producto: S.pA, id_sede: S.sedeTie.id_sede, por_mayor: true })).precio_usd) > 0)
    const s = ok(await api.post('/api/ventas/subtotal', { id_sede: S.sedeTie.id_sede, items: [S.idsA[0], S.idsA[1]], por_mayor: false }))
    assert.equal(num(s.subtotal_usd), 360)
  })

  it('reserva un item y cancela la reserva: el item vuelve a Disponible', async () => {
    const id = ok(await api.post('/api/reservas', { id_cliente: S.cliente, id_usuario: S.uVen.id_usuario, ids_item: [S.idsA[2]], horas: 48 }), 201).id_reserva
    assert.ok(id)
    assert.equal(norm(ok(await api.get(`/api/items/${S.idsA[2]}`)).nombre_estado), 'reservado')
    assert.equal(norm(ok(await api.get(`/api/reservas/${id}`)).estado_reserva), 'activa')
    assert.deepEqual(esArreglo(ok(await api.get(`/api/reservas/${id}/items`))).map((i) => i.id_item), [S.idsA[2]])
    ok(await api.post(`/api/reservas/${id}/cerrar`, { estado_final: 'Cancelada' }))
    assert.equal(norm(ok(await api.get(`/api/reservas/${id}`)).estado_reserva), 'cancelada')
    assert.equal(norm(ok(await api.get(`/api/items/${S.idsA[2]}`)).nombre_estado), 'disponible')
    assert.equal((await api.post(`/api/reservas/${id}/cerrar`, { estado_final: 'Cancelada' })).status, 400) // ya cerrada
  })

  it('crea otra reserva (se completara con la venta), la lista y ejecuta "vencer"', async () => {
    S.reserva = ok(await api.post('/api/reservas', { id_cliente: S.cliente, id_usuario: S.uVen.id_usuario, ids_item: [S.idsB[0]] }), 201).id_reserva
    ok(await api.post('/api/reservas/vencer'))
    const l = esArreglo(ok(await api.get('/api/reservas', { id_cliente: S.cliente, estado: 'Activa', id_usuario: S.uVen.id_usuario })))
    assert.ok(l.some((r) => r.id_reserva === S.reserva))
  })

  it('registra la venta: precios, descuento, factura, items Vendidos y reserva Completada', async () => {
    S.itemsVenta = [S.idsA[0], S.idsA[1], S.idsB[0]]
    const v = ok(await api.post('/api/ventas', {
      id_sede: S.sedeTie.id_sede, id_usuario: S.uVen.id_usuario, cliente_documento: S.nit, cliente_nombre: 'Cliente Test ' + R,
      items: S.itemsVenta, por_mayor: false, nro_factura: 'F' + R,
    }), 201)
    S.venta = v.id_venta
    assert.ok(S.venta)
    assert.ok(v.avisos.some((a) => a.includes('ALERTA DE REABASTECIMIENTO')), 'se esperaba la alerta de reabastecimiento: ' + JSON.stringify(v.avisos))

    const d = ok(await api.get(`/api/ventas/${S.venta}`))
    assert.equal(d.nro_factura, 'F' + R)
    assert.equal(d.id_cliente, S.cliente)
    assert.ok(num(d.monto_total_usd) > 0)
    assert.equal(esArreglo(ok(await api.get(`/api/ventas/${S.venta}/detalles`))).length, 3)
    for (const id of S.itemsVenta) assert.equal(norm(ok(await api.get(`/api/items/${id}`)).nombre_estado), 'vendido')
    assert.equal(norm(ok(await api.get(`/api/reservas/${S.reserva}`)).estado_reserva), 'completada')
  })

  it('lista ventas con filtros y paginacion', async () => {
    const l = esArreglo(ok(await api.get('/api/ventas', { id_sede: S.sedeTie.id_sede, id_cliente: S.cliente, id_usuario: S.uVen.id_usuario, desde: hoy, hasta: hoy, limite: 5, desplazamiento: 0 })))
    assert.ok(l.some((x) => x.id_venta === S.venta))
  })

  it('el stock queda en alerta y el cliente acumula gasto del mes', async () => {
    const alertas = esArreglo(ok(await api.get('/api/stock', { id_sede: S.sedeTie.id_sede, id_producto: S.pA, solo_alertas: true })))
    assert.equal(alertas.length, 1)
    assert.equal(alertas[0].alerta_stock_minimo, true)
    assert.ok(num(ok(await api.get(`/api/clientes/${S.cliente}`)).gasto_mes_usd) > 0)
  })

  it('no se puede vender un item ya vendido (400)', async () => {
    const r = await api.post('/api/ventas', { id_sede: S.sedeTie.id_sede, id_usuario: S.uVen.id_usuario, cliente_documento: S.nit, cliente_nombre: 'X', items: [S.idsA[0]] })
    assert.equal(r.status, 400)
    assert.ok(r.body.error)
  })
})

// =====================================================================
describe('9. Errores comunes de la API', () => {
  it('404 al pedir un registro que no existe', async () => {
    for (const ruta of ['/api/usuarios/999999', '/api/productos/999999', '/api/productos/id-por-nombre?nombre=Inexistente' + R, '/api/compras/999999',
      '/api/recepciones/999999', '/api/traslados/999999', '/api/items/NOEXISTE' + R, '/api/clientes/999999',
      '/api/reservas/999999', '/api/ventas/999999', '/api/reclamos/999999']) {
      const r = await api.raw('GET', ruta)
      assert.equal(r.status, 404, ruta + ' -> ' + r.status)
      assert.ok(r.body.error)
    }
  })

  it('400 por parametro faltante, tipo invalido o JSON roto', async () => {
    assert.equal((await api.raw('GET', '/api/productos/existe')).status, 400)
    assert.equal((await api.raw('GET', '/api/usuarios/abc')).status, 400)
    assert.equal((await api.textoCrudo('/api/roles', '{no es json')).status, 400)
  })

  it('las listas sin resultados devuelven [] (no error)', async () => {
    assert.deepEqual(ok(await api.get('/api/productos', { buscar: 'zzz-nada-' + R })), [])
  })
})

// =====================================================================
describe('10. Cobertura', () => {
  it(`se usaron los ${api.total} endpoints del documento`, () => {
    const f = api.faltantes()
    assert.equal(f.length, 0, 'Endpoints sin probar:\n' + f.join('\n'))
  })
})
