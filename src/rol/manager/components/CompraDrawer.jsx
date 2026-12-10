import { useState } from 'react';
import useApi from '../hooks/useApi';
import { post, put } from '../services/managerApi';
import Modal, { FormModal } from './Modal';
import { Field, numero, requerido } from './Field';
import { ErrorBox, Spinner } from './States';
import { EstadoBadge } from './Badge';
import Icon from './Icons';
import { useToast } from './Toast';
import { money, fecha, num } from '../utils/format';

// Detalle de un pedido de compra con las acciones permitidas según su estado.
export default function CompraDrawer({ idCompra, onClose, onChanged }) {
  const toast = useToast();
  const cab = useApi(`/api/compras/${idCompra}`);
  const det = useApi(`/api/compras/${idCompra}/detalles`);
  const [modal, setModal] = useState(null); // 'agregar' | 'aprobar' | 'abortar' | {fisicos: detalle}

  const c = cab.data;
  const detalles = det.data || [];
  const recargar = () => { cab.reload(); det.reload(); onChanged(); };
  const hecho = (msg) => { toast.success(msg); setModal(null); recargar(); };

  return (
    <Modal variant="drawer" width={720} title={`Pedido #${idCompra}`} subtitle={c ? c.nombre_proveedor : ''} onClose={onClose}>
      {cab.loading && !c && <Spinner />}
      {cab.error && <ErrorBox message={cab.error} onRetry={cab.reload} />}
      {c && (
        <>
          <div className="mg-drawer-top">
            <EstadoBadge estado={c.estado_del_pedido} />
            <div className="mg-actions">
              {c.estado_del_pedido === 'Pendiente' && (
                <>
                  <button className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => setModal('agregar')}><Icon name="mas" size={14} />Agregar producto</button>
                  <button className="mg-btn mg-btn-primary mg-btn-sm" disabled={detalles.length === 0} title={detalles.length === 0 ? 'Agrega al menos un producto' : ''} onClick={() => setModal('aprobar')}>Aprobar pedido</button>
                </>
              )}
              {['Pendiente', 'Por llegar'].includes(c.estado_del_pedido) && (
                <button className="mg-btn mg-btn-danger-ghost mg-btn-sm" onClick={() => setModal('abortar')}>Abortar</button>
              )}
            </div>
          </div>

          <dl className="mg-kv mg-kv-2">
            <dt>Proveedor</dt><dd>{c.nombre_proveedor}</dd>
            <dt>Agente logístico</dt><dd>{c.nombre_agente || '—'}</dd>
            <dt>Factura comercial</dt><dd>{String(c.factura_comercial || '').startsWith('PEND-') ? 'Pendiente de asignar' : c.factura_comercial || '—'}</dd>
            <dt>Fecha</dt><dd>{fecha(c.fecha_compra)}</dd>
            <dt>Moneda</dt><dd>{c.codigo_iso} (tasa {c.tasa_cambio})</dd>
            <dt>Total origen</dt><dd>{num(c.monto_total_origen)} {c.codigo_iso}</dd>
            <dt>Total USD</dt><dd><strong>{money(c.monto_total_usd)}</strong></dd>
            <dt>Flete marítimo</dt><dd>{c.costo_flete_maritimo == null ? '—' : money(c.costo_flete_maritimo)}</dd>
            <dt>Honorarios</dt><dd>{c.honorarios == null ? '—' : money(c.honorarios)}</dd>
            <dt>Volumen contenedor</dt><dd>{c.volumen_total_conteiner_m3 == null ? '—' : `${c.volumen_total_conteiner_m3} m³`}</dd>
          </dl>

          <h3 className="mg-section-title">Productos del pedido</h3>
          {det.error && <ErrorBox message={det.error} onRetry={det.reload} />}
          {det.loading ? <Spinner /> : detalles.length === 0 ? (
            <p className="mg-muted">Este pedido aún no tiene productos.</p>
          ) : (
            <div className="mg-table-wrap mg-inner-table">
              <table className="mg-table">
                <thead><tr><th>Producto</th><th className="mg-right">Cant.</th><th className="mg-right">Precio origen</th><th className="mg-right">Precio USD</th><th>Datos físicos</th><th /></tr></thead>
                <tbody>
                  {detalles.map((d) => (
                    <tr key={d.id_detalle_compra}>
                      <td><strong>{d.nombre_producto}</strong></td>
                      <td className="mg-right">{d.cantidad_unidades}</td>
                      <td className="mg-right">{num(d.precio_unitario_origen)}</td>
                      <td className="mg-right">{money(d.precio_unitario_usd)}</td>
                      <td>{d.nr_cajas ? `${d.nr_cajas} cajas · ${d.peso_bruto_kg} kg` : <span className="mg-muted">Sin registrar</span>}</td>
                      <td className="mg-right">
                        {c.estado_del_pedido === 'Pendiente' && <button className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => setModal({ fisicos: d })}>Datos físicos</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {modal === 'agregar' && <AgregarProducto idCompra={idCompra} onClose={() => setModal(null)} onDone={() => hecho('Producto agregado al pedido.')} />}
      {modal === 'aprobar' && c && <Aprobar compra={c} onClose={() => setModal(null)} onDone={() => hecho('Pedido aprobado. Ahora está «Por llegar».')} />}
      {modal === 'abortar' && (
        <FormModal title="Abortar pedido" danger submitLabel="Sí, abortar" onClose={() => setModal(null)}
          onSubmit={async () => { await post(`/api/compras/${idCompra}/abortar`); hecho('Pedido abortado.'); }}>
          <p className="mg-confirm">¿Seguro que quieres abortar el pedido #{idCompra}? Un pedido abortado no se puede reactivar.</p>
        </FormModal>
      )}
      {modal?.fisicos && <DatosFisicos detalle={modal.fisicos} onClose={() => setModal(null)} onDone={() => hecho('Datos físicos guardados.')} />}
    </Modal>
  );
}

function AgregarProducto({ idCompra, onClose, onDone }) {
  const productos = useApi('/api/productos');
  const [f, setF] = useState({ producto: '', cantidad: '', precio: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    await post(`/api/compras/${idCompra}/detalles`, {
      id_producto: Number(requerido(f.producto, 'Producto')),
      cantidad: numero(f.cantidad, 'Cantidad', { min: 0, entero: true, minExclusivo: true }),
      precio_unitario_origen: numero(f.precio, 'Precio unitario', { min: 0, minExclusivo: true }),
    });
    onDone();
  };
  return (
    <FormModal title="Agregar producto" subtitle="El precio va en la moneda del pedido." onClose={onClose} onSubmit={guardar} submitLabel="Agregar">
      <Field label="Producto" required>
        <select className="mg-input" value={f.producto} onChange={set('producto')} autoFocus>
          <option value="">Selecciona...</option>
          {(productos.data || []).map((p) => <option key={p.id_producto} value={p.id_producto}>{p.nombre_producto}</option>)}
        </select>
      </Field>
      <div className="mg-grid-2">
        <Field label="Cantidad" required><input className="mg-input" type="number" min="1" step="1" value={f.cantidad} onChange={set('cantidad')} /></Field>
        <Field label="Precio unitario" required><input className="mg-input" type="number" min="0" step="0.01" value={f.precio} onChange={set('precio')} /></Field>
      </div>
    </FormModal>
  );
}

function DatosFisicos({ detalle, onClose, onDone }) {
  const [f, setF] = useState({ cajas: detalle.nr_cajas || '', vol: detalle.volumen_caja_m3 || '', neto: detalle.peso_neto_kg || '', bruto: detalle.peso_bruto_kg || '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const neto = numero(f.neto, 'Peso neto', { min: 0, minExclusivo: true });
    const bruto = numero(f.bruto, 'Peso bruto', { min: 0, minExclusivo: true });
    if (bruto < neto) throw new Error('El peso bruto no puede ser menor al peso neto.');
    await put(`/api/compras/detalles/${detalle.id_detalle_compra}/datos-fisicos`, {
      nr_cajas: numero(f.cajas, 'Número de cajas', { min: 0, entero: true, minExclusivo: true }),
      volumen_caja_m3: numero(f.vol, 'Volumen por caja', { min: 0, minExclusivo: true }),
      peso_neto_kg: neto,
      peso_bruto_kg: bruto,
    });
    onDone();
  };
  return (
    <FormModal title="Datos físicos" subtitle={detalle.nombre_producto} onClose={onClose} onSubmit={guardar} submitLabel="Guardar datos">
      <div className="mg-grid-2">
        <Field label="Número de cajas" required><input className="mg-input" type="number" min="1" step="1" value={f.cajas} onChange={set('cajas')} autoFocus /></Field>
        <Field label="Volumen por caja (m³)" required><input className="mg-input" type="number" min="0" step="0.01" value={f.vol} onChange={set('vol')} /></Field>
        <Field label="Peso neto (kg)" required><input className="mg-input" type="number" min="0" step="0.01" value={f.neto} onChange={set('neto')} /></Field>
        <Field label="Peso bruto (kg)" required><input className="mg-input" type="number" min="0" step="0.01" value={f.bruto} onChange={set('bruto')} /></Field>
      </div>
    </FormModal>
  );
}

function Aprobar({ compra, onClose, onDone }) {
  const agentes = useApi('/api/agentes');
  const monedas = useApi('/api/monedas');
  const [f, setF] = useState({ agente: '', factura: '', moneda: String(compra.id_moneda || ''), flete: '', volumen: '', honorarios: '', neto: '', bruto: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const guardar = async () => {
    const body = {
      id_agente: Number(requerido(f.agente, 'Agente logístico')),
      factura_comercial: requerido(f.factura, 'Factura comercial'),
      id_moneda: Number(requerido(f.moneda, 'Moneda')),
      costo_flete_maritimo: numero(f.flete, 'Flete marítimo', { min: 0 }),
      volumen_total_conteiner_m3: numero(f.volumen, 'Volumen del contenedor', { min: 0, minExclusivo: true }),
      honorarios: numero(f.honorarios, 'Honorarios', { min: 0 }),
    };
    if (f.neto !== '') body.peso_neto_total = numero(f.neto, 'Peso neto total', { min: 0 });
    if (f.bruto !== '') body.peso_bruto_total = numero(f.bruto, 'Peso bruto total', { min: 0 });
    await post(`/api/compras/${compra.id_compra}/aprobar`, body);
    onDone();
  };
  return (
    <FormModal title="Aprobar pedido" subtitle="Se calculan los montos y el flete por unidad. Cada producto debe tener sus datos físicos." width={560} onClose={onClose} onSubmit={guardar} submitLabel="Aprobar pedido">
      <div className="mg-grid-2">
        <Field label="Agente logístico" required>
          <select className="mg-input" value={f.agente} onChange={set('agente')} autoFocus>
            <option value="">Selecciona...</option>
            {(agentes.data || []).map((a) => <option key={a.id_agente} value={a.id_agente}>{a.nombre_agente}</option>)}
          </select>
        </Field>
        <Field label="Factura comercial" required><input className="mg-input" value={f.factura} onChange={set('factura')} maxLength={50} /></Field>
        <Field label="Moneda del pedido" required>
          <select className="mg-input" value={f.moneda} onChange={set('moneda')}>
            <option value="">Selecciona...</option>
            {(monedas.data || []).map((m) => <option key={m.id_moneda} value={m.id_moneda}>{m.codigo_iso} · {m.nombre_moneda}</option>)}
          </select>
        </Field>
        <Field label="Flete marítimo total" required><input className="mg-input" type="number" min="0" step="0.01" value={f.flete} onChange={set('flete')} /></Field>
        <Field label="Volumen del contenedor (m³)" required><input className="mg-input" type="number" min="0" step="0.01" value={f.volumen} onChange={set('volumen')} /></Field>
        <Field label="Honorarios del agente" required><input className="mg-input" type="number" min="0" step="0.01" value={f.honorarios} onChange={set('honorarios')} /></Field>
        <Field label="Peso neto total (kg)"><input className="mg-input" type="number" min="0" step="0.01" value={f.neto} onChange={set('neto')} /></Field>
        <Field label="Peso bruto total (kg)"><input className="mg-input" type="number" min="0" step="0.01" value={f.bruto} onChange={set('bruto')} /></Field>
      </div>
    </FormModal>
  );
}
