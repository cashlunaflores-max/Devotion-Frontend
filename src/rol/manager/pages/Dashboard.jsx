import { useMemo } from 'react';
import useApi from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Icon from '../components/Icons';
import { ErrorBox, Empty } from '../components/States';
import { EstadoBadge } from '../components/Badge';
import { money, num, fecha, sumar, localISO } from '../utils/format';

const SEGMENTOS = [
  { key: 'stock_disponible', label: 'Disponible', cls: 'seg-ok' },
  { key: 'stock_reservado', label: 'Reservado', cls: 'seg-res' },
  { key: 'stock_en_transito', label: 'En tránsito', cls: 'seg-tra' },
  { key: 'stock_bloqueado', label: 'Bloqueado', cls: 'seg-blo' },
];

export default function Dashboard({ onNavigate }) {
  const hoy = new Date();
  const desde = localISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1));

  const stock = useApi('/api/stock');
  const ventas = useApi('/api/ventas', { desde, limite: 1000 });
  const porLlegar = useApi('/api/compras', { estado: 'Por llegar' });
  const reservas = useApi('/api/reservas', { estado: 'Activa' });
  const reclamos = useApi('/api/reclamos', { estado: 'Pendiente' });

  const errores = [stock, ventas, porLlegar, reservas, reclamos].map((r) => r.error).filter(Boolean);
  const recargar = () => [stock, ventas, porLlegar, reservas, reclamos].forEach((r) => r.reload());

  const listaStock = stock.data || [];
  const listaVentas = ventas.data || [];
  const alertas = listaStock.filter((s) => s.alerta_stock_minimo);

  const porSede = useMemo(() => {
    const mapa = {};
    listaStock.forEach((s) => {
      const m = (mapa[s.nombre_sede] ||= { sede: s.nombre_sede, stock_disponible: 0, stock_reservado: 0, stock_en_transito: 0, stock_bloqueado: 0 });
      SEGMENTOS.forEach((seg) => { m[seg.key] += Number(s[seg.key] || 0); });
    });
    return Object.values(mapa).map((m) => ({ ...m, total: SEGMENTOS.reduce((a, s) => a + m[s.key], 0) }));
  }, [listaStock]);

  const porDia = useMemo(() => {
    const mapa = {};
    listaVentas.forEach((v) => { mapa[v.fecha_venta] = (mapa[v.fecha_venta] || 0) + Number(v.monto_total_usd || 0); });
    return Object.entries(mapa).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-10);
  }, [listaVentas]);
  const maxDia = Math.max(1, ...porDia.map(([, v]) => v));

  return (
    <>
      <PageHeader
        title="Resumen del negocio"
        subtitle="Estado del inventario, ventas del mes y pendientes que necesitan tu decisión."
        actions={<button className="mg-btn mg-btn-ghost" onClick={recargar}><Icon name="recargar" size={16} />Actualizar</button>}
      />

      {errores.length > 0 && <ErrorBox message={errores[0]} onRetry={recargar} />}

      <section className="mg-stats">
        <StatCard icon="ventas" tone="blue" label="Ventas del mes" value={money(sumar(listaVentas, 'monto_total_usd'), 0)} hint={`${num(listaVentas.length)} ventas registradas`} />
        <StatCard icon="inventario" tone="green" label="Unidades disponibles" value={num(sumar(listaStock, 'stock_disponible'))} hint={`${num(porSede.length)} sedes con stock`} />
        <StatCard icon="alerta" tone={alertas.length ? 'red' : 'green'} label="Alertas de stock" value={num(alertas.length)} hint={alertas.length ? 'Productos en o bajo su mínimo' : 'Todo sobre el mínimo'} />
        <StatCard icon="compras" tone="violet" label="Pedidos por llegar" value={num((porLlegar.data || []).length)} hint="Esperando recepción en Zofri" />
        <StatCard icon="reserva" tone="amber" label="Reservas activas" value={num((reservas.data || []).length)} hint="Ítems apartados para clientes" />
        <StatCard icon="reclamo" tone="slate" label="Reclamos pendientes" value={num((reclamos.data || []).length)} hint="Faltantes o dañados sin resolver" />
      </section>

      <section className="mg-panel mg-panel-hero">
        <header className="mg-panel-head">
          <div>
            <h2>Salud del inventario por sede</h2>
            <p>Cómo está repartida la mercadería hoy.</p>
          </div>
          <ul className="mg-legend">
            {SEGMENTOS.map((s) => <li key={s.key}><i className={s.cls} />{s.label}</li>)}
          </ul>
        </header>
        {stock.loading && <div className="mg-skel mg-skel-block" />}
        {!stock.loading && porSede.length === 0 && <Empty title="Sin stock registrado" text="Cuando se reciban productos en una sede aparecerán aquí." />}
        <div className="mg-sede-list">
          {porSede.map((s) => (
            <div className="mg-sede-row" key={s.sede}>
              <div className="mg-sede-name"><strong>{s.sede}</strong><span>{num(s.total)} unidades</span></div>
              <div className="mg-stack" role="img" aria-label={`Distribución de stock en ${s.sede}`}>
                {SEGMENTOS.map((seg) => s[seg.key] > 0 && (
                  <span key={seg.key} className={seg.cls} style={{ flexGrow: s[seg.key] }} title={`${seg.label}: ${s[seg.key]}`}>{s[seg.key]}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mg-dash-grid">
        <section className="mg-panel">
          <header className="mg-panel-head"><div><h2>Ventas por día</h2><p>Últimos días con movimiento este mes (USD).</p></div></header>
          {ventas.loading ? <div className="mg-skel mg-skel-block" /> : porDia.length === 0 ? (
            <Empty title="Aún no hay ventas este mes" />
          ) : (
            <div className="mg-bars">
              {porDia.map(([dia, total]) => (
                <div className="mg-bar-col" key={dia} title={`${fecha(dia)}: ${money(total)}`}>
                  <span className="mg-bar-val">{money(total, 0)}</span>
                  <span className="mg-bar" style={{ height: `${Math.max(6, (total / maxDia) * 100)}%` }} />
                  <span className="mg-bar-day">{fecha(dia).slice(0, 5)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mg-panel">
          <header className="mg-panel-head">
            <div><h2>Reabastecer pronto</h2><p>Productos en o bajo su stock mínimo.</p></div>
            <button className="mg-link" onClick={() => onNavigate('inventario')}>Ver inventario</button>
          </header>
          {stock.loading ? <div className="mg-skel mg-skel-block" /> : alertas.length === 0 ? (
            <Empty title="Sin alertas" text="Ningún producto está bajo su mínimo." />
          ) : (
            <ul className="mg-list">
              {alertas.slice(0, 6).map((a) => (
                <li key={`${a.id_sede}-${a.id_producto}`}>
                  <div><strong>{a.nombre_producto}</strong><span>{a.nombre_sede}</span></div>
                  <span className="mg-stock-low">{a.stock_disponible} / mín. {a.stock_minimo}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mg-panel mg-panel-wide">
          <header className="mg-panel-head">
            <div><h2>Últimas ventas</h2><p>Las cinco más recientes del mes.</p></div>
            <button className="mg-link" onClick={() => onNavigate('ventas')}>Ver todas</button>
          </header>
          {ventas.loading ? <div className="mg-skel mg-skel-block" /> : listaVentas.length === 0 ? (
            <Empty title="Sin ventas todavía" />
          ) : (
            <ul className="mg-list">
              {listaVentas.slice(0, 5).map((v) => (
                <li key={v.id_venta}>
                  <div><strong>{v.nro_factura} · {v.cliente}</strong><span>{v.nombre_sede} · {fecha(v.fecha_venta)} · {v.vendedor}</span></div>
                  <span className="mg-money">{money(v.monto_total_usd)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mg-panel mg-panel-wide">
          <header className="mg-panel-head">
            <div><h2>Pedidos en camino</h2><p>Compras aprobadas que aún no llegan al almacén.</p></div>
            <button className="mg-link" onClick={() => onNavigate('compras')}>Ver compras</button>
          </header>
          {porLlegar.loading ? <div className="mg-skel mg-skel-block" /> : (porLlegar.data || []).length === 0 ? (
            <Empty title="Nada en camino" />
          ) : (
            <ul className="mg-list">
              {porLlegar.data.slice(0, 5).map((c) => (
                <li key={c.id_compra}>
                  <div><strong>Pedido #{c.id_compra} · {c.nombre_proveedor}</strong><span>{c.factura_comercial} · {fecha(c.fecha_compra)}</span></div>
                  <span><EstadoBadge estado={c.estado_del_pedido} /> <b className="mg-money">{money(c.monto_total_usd)}</b></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
