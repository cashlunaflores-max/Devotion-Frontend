import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import { put } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import { FormModal } from '../components/Modal';
import { Field, SearchInput, numero } from '../components/Field';
import Badge from '../components/Badge';
import { useToast } from '../components/Toast';
import { money, fechaHora, sinTildes } from '../utils/format';

export default function Precios({ user }) {
  const toast = useToast();
  const sedes = useApi('/api/sedes', { tipo: 'Tienda' });
  const [sede, setSede] = useState('');
  const [buscar, setBuscar] = useState('');
  const [sinPrecio, setSinPrecio] = useState(false);
  const [editar, setEditar] = useState(null);
  const precios = useApi('/api/precios', { id_sede: sede });

  const filas = useMemo(() => (precios.data || []).filter((p) =>
    (!buscar || sinTildes(p.nombre_producto).includes(sinTildes(buscar))) &&
    (!sinPrecio || p.precio_venta_usd === null || p.precio_venta_usd === undefined)
  ), [precios.data, buscar, sinPrecio]);

  const pendientes = (precios.data || []).filter((p) => p.precio_venta_usd == null).length;

  return (
    <>
      <PageHeader
        title="Precios de venta"
        subtitle="El sistema sugiere tres precios a partir del costo desembarcado; tú decides el precio final por sede."
      />
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Buscar producto..." />
        <select className="mg-input mg-select" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las sedes</option>
          {(sedes.data || []).map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
        </select>
        <label className="mg-check">
          <input type="checkbox" checked={sinPrecio} onChange={(e) => setSinPrecio(e.target.checked)} />
          Solo sin precio de venta{pendientes > 0 && <Badge tone="amber">{pendientes}</Badge>}
        </label>
      </div>

      <DataTable
        rowKey="id_precio_producto_sede" label="precios" rows={filas} loading={precios.loading} error={precios.error} onRetry={precios.reload}
        emptyTitle="No hay precios" emptyText="Los precios sugeridos aparecen al registrar los costos de un traslado."
        columns={[
          { key: 'nombre_producto', label: 'Producto', render: (p) => <strong>{p.nombre_producto}</strong> },
          { key: 'nombre_sede', label: 'Sede' },
          { key: 'precio_recomendado_ultimo_registro_usd', label: 'Sugerido (último)', align: 'right', render: (p) => money(p.precio_recomendado_ultimo_registro_usd) },
          { key: 'precio_recomendado_promedio_usd', label: 'Sugerido (promedio)', align: 'right', render: (p) => money(p.precio_recomendado_promedio_usd) },
          { key: 'precio_recomendado_por_mayor_usd', label: 'Por mayor', align: 'right', render: (p) => money(p.precio_recomendado_por_mayor_usd) },
          { key: 'precio_venta_usd', label: 'Precio de venta', align: 'right', render: (p) => p.precio_venta_usd == null ? <Badge tone="amber">Sin definir</Badge> : <strong className="mg-money">{money(p.precio_venta_usd)}</strong> },
          { key: 'fecha_actualizacion', label: 'Actualizado', render: (p) => <><span>{fechaHora(p.fecha_actualizacion)}</span>{p.usuario && <small className="mg-sub">{p.usuario}</small>}</> },
          { key: 'acc', label: '', align: 'right', render: (p) => <button className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => setEditar(p)}>{p.precio_venta_usd == null ? 'Fijar precio' : 'Cambiar'}</button> },
        ]}
      />

      {editar && (
        <PrecioModal
          fila={editar} user={user} onClose={() => setEditar(null)}
          onDone={() => { toast.success('Precio de venta actualizado.'); setEditar(null); precios.reload(); }}
        />
      )}
    </>
  );
}

function PrecioModal({ fila, user, onClose, onDone }) {
  const [valor, setValor] = useState(fila.precio_venta_usd ?? '');
  const sugeridos = [
    ['Último', fila.precio_recomendado_ultimo_registro_usd],
    ['Promedio', fila.precio_recomendado_promedio_usd],
    ['Por mayor', fila.precio_recomendado_por_mayor_usd],
  ].filter(([, v]) => v != null);

  const guardar = async () => {
    const precio = numero(valor, 'Precio de venta', { min: 0, minExclusivo: true });
    await put(`/api/precios/${fila.id_precio_producto_sede}/venta`, { precio_venta_usd: precio, id_usuario: user.id_usuario });
    onDone();
  };

  return (
    <FormModal title="Precio de venta" subtitle={`${fila.nombre_producto} · ${fila.nombre_sede}`} onClose={onClose} onSubmit={guardar} submitLabel="Guardar precio">
      {sugeridos.length > 0 && (
        <div className="mg-suggest">
          <span>Toca un precio sugerido para usarlo:</span>
          <div>{sugeridos.map(([n, v]) => <button type="button" key={n} className="mg-chip-btn" onClick={() => setValor(Number(v).toFixed(2))}>{n}<b>{money(v)}</b></button>)}</div>
        </div>
      )}
      <Field label="Precio de venta (USD)" required>
        <input className="mg-input" type="number" step="0.01" min="0" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
      </Field>
    </FormModal>
  );
}
