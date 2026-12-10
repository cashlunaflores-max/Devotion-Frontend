import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../services/managerApi';
import PageHeader from '../components/PageHeader';
import Tabs from '../components/Tabs';
import DataTable from '../components/DataTable';
import Modal, { FormModal } from '../components/Modal';
import { SearchInput } from '../components/Field';
import { ErrorBox, Spinner } from '../components/States';
import { EstadoBadge } from '../components/Badge';
import { useToast } from '../components/Toast';
import { money, fecha, fechaHora, pct, sinTildes, localISO } from '../utils/format';

export default function Ventas() {
  const [tab, setTab] = useState('ventas');
  return (
    <>
      <PageHeader title="Ventas y reservas" subtitle="Seguimiento de lo vendido en cada tienda y de los ítems apartados para clientes." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'ventas', label: 'Ventas' }, { id: 'reservas', label: 'Reservas' }]} />
      {tab === 'ventas' ? <VentasTab /> : <ReservasTab />}
    </>
  );
}

function VentasTab() {
  const hoy = new Date();
  const [sede, setSede] = useState('');
  const [desde, setDesde] = useState(localISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)));
  const [hasta, setHasta] = useState(localISO(hoy));
  const [buscar, setBuscar] = useState('');
  const [ver, setVer] = useState(null);
  const sedes = useApi('/api/sedes', { tipo: 'Tienda' });
  const ventas = useApi('/api/ventas', { id_sede: sede, desde, hasta, limite: 2000 });

  const filas = useMemo(() => (ventas.data || []).filter((v) =>
    !buscar || sinTildes(`${v.nro_factura} ${v.cliente} ${v.nit_ci} ${v.vendedor}`).includes(sinTildes(buscar))
  ), [ventas.data, buscar]);
  const total = filas.reduce((a, v) => a + Number(v.monto_total_usd || 0), 0);

  return (
    <>
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Factura, cliente, NIT/CI o vendedor..." />
        <select className="mg-input mg-select" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las tiendas</option>
          {(sedes.data || []).map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
        </select>
        <label className="mg-date">Desde<input className="mg-input" type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="mg-date">Hasta<input className="mg-input" type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} /></label>
        <span className="mg-total-pill">Total del período <b>{money(total)}</b></span>
      </div>
      <DataTable
        rowKey="id_venta" label="ventas" rows={filas} loading={ventas.loading} error={ventas.error} onRetry={ventas.reload} onRowClick={setVer}
        emptyTitle="No hay ventas en este período" emptyText="Amplía el rango de fechas o cambia la tienda."
        columns={[
          { key: 'nro_factura', label: 'Factura', render: (v) => <strong>{v.nro_factura}</strong> },
          { key: 'fecha_venta', label: 'Fecha', render: (v) => fecha(v.fecha_venta) },
          { key: 'cliente', label: 'Cliente', render: (v) => <>{v.cliente}<small className="mg-sub">{v.nit_ci}</small></> },
          { key: 'vendedor', label: 'Vendedor' },
          { key: 'nombre_sede', label: 'Tienda' },
          { key: 'total_items', label: 'Ítems', align: 'center' },
          { key: 'descuento', label: 'Dto.', align: 'right', render: (v) => pct(v.descuento) },
          { key: 'monto_total_usd', label: 'Total USD', align: 'right', render: (v) => <strong className="mg-money">{money(v.monto_total_usd)}</strong> },
        ]}
      />
      {ver && <VentaDrawer venta={ver} onClose={() => setVer(null)} />}
    </>
  );
}

function VentaDrawer({ venta, onClose }) {
  const det = useApi(`/api/ventas/${venta.id_venta}/detalles`);
  return (
    <Modal variant="drawer" width={620} title={`Venta ${venta.nro_factura}`} subtitle={`${venta.nombre_sede} · ${fecha(venta.fecha_venta)}`} onClose={onClose}>
      <dl className="mg-kv mg-kv-2">
        <dt>Cliente</dt><dd>{venta.cliente}</dd>
        <dt>NIT / CI</dt><dd>{venta.nit_ci}</dd>
        <dt>Vendedor</dt><dd>{venta.vendedor}</dd>
        <dt>Descuento</dt><dd>{pct(venta.descuento)}</dd>
        <dt>Total</dt><dd><strong>{money(venta.monto_total_usd)}</strong></dd>
      </dl>
      <h3 className="mg-section-title">Ítems vendidos</h3>
      {det.error && <ErrorBox message={det.error} onRetry={det.reload} />}
      {det.loading ? <Spinner /> : (
        <div className="mg-table-wrap mg-inner-table">
          <table className="mg-table">
            <thead><tr><th>IMEI / serie</th><th>Producto</th><th className="mg-right">Precio</th><th className="mg-right">Dto.</th></tr></thead>
            <tbody>
              {(det.data || []).map((d) => (
                <tr key={d.id_detalle_venta}>
                  <td><code className="mg-mono">{d.id_item}</code></td>
                  <td>{d.nombre_producto}</td>
                  <td className="mg-right">{money(d.precio_unitario_venta_usd)}</td>
                  <td className="mg-right">{money(d.descuento_unitario)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

function ReservasTab() {
  const [estado, setEstado] = useState('');
  const [buscar, setBuscar] = useState('');
  const [ver, setVer] = useState(null);
  const reservas = useApi('/api/reservas', { estado });

  const filas = useMemo(() => (reservas.data || []).filter((r) =>
    !buscar || sinTildes(`${r.cliente} ${r.nit_ci} ${r.usuario}`).includes(sinTildes(buscar))
  ), [reservas.data, buscar]);

  return (
    <>
      <div className="mg-toolbar">
        <SearchInput value={buscar} onChange={setBuscar} placeholder="Cliente, NIT/CI o vendedor..." />
        <select className="mg-input mg-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {['Activa', 'Cancelada', 'Vencida', 'Completada'].map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <DataTable
        rowKey="id_reserva" label="reservas" rows={filas} loading={reservas.loading} error={reservas.error} onRetry={reservas.reload} onRowClick={setVer}
        emptyTitle="No hay reservas" emptyText="Las reservas las crean los vendedores desde la tienda."
        columns={[
          { key: 'id_reserva', label: 'N.º', align: 'center', width: 70 },
          { key: 'cliente', label: 'Cliente', render: (r) => <><strong>{r.cliente}</strong><small className="mg-sub">{r.nit_ci}</small></> },
          { key: 'usuario', label: 'Vendedor' },
          { key: 'fecha_reserva', label: 'Reservada', render: (r) => fechaHora(r.fecha_reserva) },
          { key: 'fecha_vencimiento', label: 'Vence', render: (r) => fechaHora(r.fecha_vencimiento) },
          { key: 'total_items', label: 'Ítems', align: 'center' },
          { key: 'estado_reserva', label: 'Estado', align: 'center', render: (r) => <EstadoBadge estado={r.estado_reserva} /> },
        ]}
      />
      {ver && <ReservaDrawer reserva={ver} onClose={() => setVer(null)} onChanged={reservas.reload} />}
    </>
  );
}

function ReservaDrawer({ reserva, onClose, onChanged }) {
  const toast = useToast();
  const items = useApi(`/api/reservas/${reserva.id_reserva}/items`);
  const [cancelar, setCancelar] = useState(false);

  return (
    <Modal variant="drawer" width={560} title={`Reserva #${reserva.id_reserva}`} subtitle={reserva.cliente} onClose={onClose}>
      <div className="mg-drawer-top">
        <EstadoBadge estado={reserva.estado_reserva} />
        {reserva.estado_reserva === 'Activa' && <button className="mg-btn mg-btn-danger-ghost mg-btn-sm" onClick={() => setCancelar(true)}>Cancelar reserva</button>}
      </div>
      <dl className="mg-kv mg-kv-2">
        <dt>NIT / CI</dt><dd>{reserva.nit_ci}</dd>
        <dt>Vendedor</dt><dd>{reserva.usuario}</dd>
        <dt>Reservada</dt><dd>{fechaHora(reserva.fecha_reserva)}</dd>
        <dt>Vence</dt><dd>{fechaHora(reserva.fecha_vencimiento)}</dd>
      </dl>
      <h3 className="mg-section-title">Ítems reservados</h3>
      {items.error && <ErrorBox message={items.error} onRetry={items.reload} />}
      {items.loading ? <Spinner /> : (
        <div className="mg-table-wrap mg-inner-table">
          <table className="mg-table">
            <thead><tr><th>IMEI / serie</th><th>Producto</th><th>Estado actual</th></tr></thead>
            <tbody>
              {(items.data || []).map((i) => (
                <tr key={i.id_detalle_reserva}><td><code className="mg-mono">{i.id_item}</code></td><td>{i.nombre_producto}</td><td><EstadoBadge estado={i.estado_item} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cancelar && (
        <FormModal title="Cancelar reserva" danger submitLabel="Sí, cancelar" onClose={() => setCancelar(false)}
          onSubmit={async () => {
            await post(`/api/reservas/${reserva.id_reserva}/cerrar`, { estado_final: 'Cancelada' });
            toast.success('Reserva cancelada. Los ítems vuelven a estar disponibles.');
            onChanged();
            onClose();
          }}>
          <p className="mg-confirm">Los ítems de la reserva #{reserva.id_reserva} volverán a estar disponibles para la venta.</p>
        </FormModal>
      )}
    </Modal>
  );
}
