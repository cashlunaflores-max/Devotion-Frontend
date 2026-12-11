import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import CompraDrawer from '../components/CompraDrawer';
import { FormModal } from '../components/Modal';
import { Field, SearchInput, requerido } from '../components/Field';
import { EstadoBadge } from '../components/Badge';
import Icon from '../components/Icons';
import { useToast } from '../components/Toast';
import { money, fecha, sinTildes } from '../utils/format';

const ESTADOS = ['Pendiente', 'Por llegar', 'Recibido', 'Completado', 'Abortado'];

export default function Compras() {
  const [estado, setEstado] = useState('');
  const [buscar, setBuscar] = useState('');
  const [abierta, setAbierta] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const [contacto, setContacto] = useState(null); // 'proveedor' | 'agente'
  const toast = useToast();
  const compras = useApi('/api/compras', { estado });

  const filas = useMemo(() => (compras.data || []).filter((c) =>
    !buscar || sinTildes(`${c.nombre_proveedor} ${c.factura_comercial} ${c.id_compra}`).includes(sinTildes(buscar))
  ), [compras.data, buscar]);

  return (
    <>
      <PageHeader
        title="Compras"
        subtitle="Pedidos a proveedores: desde que se crean hasta que llegan al almacén de Zofri."
        actions={<>
          <button className="mg-btn mg-btn-ghost" onClick={() => setContacto('proveedor')}><Icon name="mas" size={16} />Proveedor</button>
          <button className="mg-btn mg-btn-ghost" onClick={() => setContacto('agente')}><Icon name="mas" size={16} />Agente</button>
          <button className="mg-btn mg-btn-primary" onClick={() => setNuevo(true)}><Icon name="mas" size={16} />Nuevo pedido</button>
        </>}
      />
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Buscar por proveedor, factura o número..." />
        <select className="mg-input mg-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <DataTable
        rowKey="id_compra" label="pedidos" rows={filas} loading={compras.loading} error={compras.error} onRetry={compras.reload} onRowClick={(c) => setAbierta(c.id_compra)}
        emptyTitle="No hay pedidos" emptyText="Crea un pedido con el botón «Nuevo pedido»."
        columns={[
          { key: 'id_compra', label: 'N.º', align: 'center', width: 70 },
          { key: 'nombre_proveedor', label: 'Proveedor', render: (c) => <strong>{c.nombre_proveedor}</strong> },
          { key: 'factura_comercial', label: 'Factura', render: (c) => (String(c.factura_comercial || '').startsWith('PEND-') ? <span className="mg-muted">Sin asignar</span> : c.factura_comercial) },
          { key: 'fecha_compra', label: 'Fecha', render: (c) => fecha(c.fecha_compra) },
          { key: 'codigo_iso', label: 'Moneda', align: 'center' },
          { key: 'total_detalles', label: 'Productos', align: 'center' },
          { key: 'monto_total_usd', label: 'Total USD', align: 'right', render: (c) => <span className="mg-money">{money(c.monto_total_usd)}</span> },
          { key: 'estado_del_pedido', label: 'Estado', align: 'center', render: (c) => <EstadoBadge estado={c.estado_del_pedido} /> },
        ]}
      />

      {contacto && <NuevoContacto tipo={contacto} onClose={() => setContacto(null)} onDone={(m) => { toast.success(m); setContacto(null); }} />}
      {nuevo && <NuevoPedido onClose={() => setNuevo(false)} onDone={(id) => { setNuevo(false); compras.reload(); setAbierta(id); }} />}
      {abierta && <CompraDrawer idCompra={abierta} onClose={() => setAbierta(null)} onChanged={compras.reload} />}
    </>
  );
}

function NuevoPedido({ onClose, onDone }) {
  const toast = useToast();
  const proveedores = useApi('/api/proveedores');
  const monedas = useApi('/api/monedas');
  const [f, setF] = useState({ proveedor: '', moneda: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const res = await post('/api/compras', {
      id_proveedor: Number(requerido(f.proveedor, 'Proveedor')),
      id_moneda: Number(requerido(f.moneda, 'Moneda')),
    });
    toast.success(`Pedido #${res.id_compra} creado. Agrega sus productos.`);
    onDone(res.id_compra);
  };
  return (
    <FormModal title="Nuevo pedido de compra" subtitle="Se crea como «Pendiente»; luego agregas productos y lo apruebas." onClose={onClose} onSubmit={guardar} submitLabel="Crear pedido">
      <Field label="Proveedor" required>
        <select className="mg-input" value={f.proveedor} onChange={set('proveedor')} autoFocus>
          <option value="">Selecciona...</option>
          {(proveedores.data || []).map((p) => <option key={p.id_proveedor} value={p.id_proveedor}>{p.nombre_proveedor}</option>)}
        </select>
      </Field>
      <Field label="Moneda de compra" required hint="La moneda en que el proveedor cobra (ej. CNY).">
        <select className="mg-input" value={f.moneda} onChange={set('moneda')}>
          <option value="">Selecciona...</option>
          {(monedas.data || []).map((m) => <option key={m.id_moneda} value={m.id_moneda}>{m.codigo_iso} · {m.nombre_moneda}</option>)}
        </select>
      </Field>
    </FormModal>
  );
}

// Crea un proveedor (POST /api/proveedores) o un agente logístico (POST /api/agentes). Ambos piden nombre, teléfono y correo.
function NuevoContacto({ tipo, onClose, onDone }) {
  const esProv = tipo === 'proveedor';
  const [f, setF] = useState({ nombre: '', telefono: '', correo: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const correo = requerido(f.correo, 'Correo');
    if (!/^\S+@\S+\.\S+$/.test(correo)) throw new Error('El correo no es válido.');
    const cuerpo = { telefono: requerido(f.telefono, 'Teléfono'), correo };
    cuerpo[esProv ? 'nombre_proveedor' : 'nombre_agente'] = requerido(f.nombre, 'Nombre');
    const res = await post(esProv ? '/api/proveedores' : '/api/agentes', cuerpo);
    onDone(res?.mensaje || `${esProv ? 'Proveedor' : 'Agente'} creado.`);
  };
  return (
    <FormModal title={esProv ? 'Nuevo proveedor' : 'Nuevo agente logístico'} onClose={onClose} onSubmit={guardar} submitLabel={esProv ? 'Crear proveedor' : 'Crear agente'}>
      <Field label="Nombre" required><input className="mg-input" value={f.nombre} onChange={set('nombre')} autoFocus /></Field>
      <Field label="Teléfono" required><input className="mg-input" value={f.telefono} onChange={set('telefono')} inputMode="tel" /></Field>
      <Field label="Correo" required><input className="mg-input" type="email" value={f.correo} onChange={set('correo')} /></Field>
    </FormModal>
  );
}