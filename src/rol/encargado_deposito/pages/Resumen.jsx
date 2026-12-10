import useApi from '../hooks/useApi';
import { Vacio, ErrorBox } from '../components/Estados';
import Badge from '../components/Badge';
import { fechaCorta, num } from '../utils/formato';

export default function Resumen({ usuario, onIr }) {
  const idSede = usuario.id_sede;
  const stock = useApi('/api/stock', { id_sede: idSede });
  const porLlegar = useApi('/api/compras', { estado: 'Por llegar' });
  const enCurso = useApi('/api/recepciones', { tipo: 'Compra', id_sede: idSede, estado: 'Incompleto' });
  const transito = useApi('/api/traslados', { estado: 'En tránsito', id_sede_origen: idSede });
  const reclamos = useApi('/api/reclamos', { estado: 'Pendiente' });

  const filasStock = stock.data || [];
  const sumar = (campo) => filasStock.reduce((a, f) => a + (f[campo] || 0), 0);
  const enAlerta = filasStock.filter((f) => f.alerta_stock_minimo);
  const valor = (q, fn) => (q.loading ? '…' : q.error ? '—' : num(fn(q.data || [])));
  const errores = [stock, porLlegar, enCurso, transito, reclamos].map((q) => q.error).filter(Boolean);

  const etapas = [
    { clave: 'llegar', titulo: 'Por llegar', valor: valor(porLlegar, (d) => d.length), nota: 'pedidos en camino', ir: 'recepciones' },
    { clave: 'recepcion', titulo: 'En recepción', valor: valor(enCurso, (d) => d.length), nota: 'recepciones abiertas', ir: 'recepciones' },
    { clave: 'almacen', titulo: 'En el almacén', valor: valor(stock, () => sumar('stock_disponible')), nota: 'unidades disponibles', ir: 'inventario' },
    { clave: 'transito', titulo: 'En tránsito', valor: valor(transito, (d) => d.length), nota: 'traslados hacia tiendas', ir: 'traslados' },
  ];

  return (
    <div className="ed-stack">
      <ErrorBox mensaje={errores[0] && `No se pudo cargar parte del resumen: ${errores[0]}`} />

      <section className="ed-card">
        <div className="ed-card__cab"><h2>Ruta de la mercadería</h2><p>De Zofri a las tiendas: dónde está tu trabajo ahora.</p></div>
        <ol className="ed-flujo">
          {etapas.map((e) => (
            <li key={e.clave}>
              <button type="button" className={`ed-etapa ed-etapa--${e.clave}`} onClick={() => onIr(e.ir)}>
                <span className="ed-etapa__valor">{e.valor}</span>
                <span className="ed-etapa__titulo">{e.titulo}</span>
                <span className="ed-etapa__nota">{e.nota}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="ed-kpis">
        <button type="button" className="ed-kpi" onClick={() => onIr('inventario')}>
          <span className="ed-kpi__valor">{valor(stock, () => sumar('stock_bloqueado'))}</span>
          <span className="ed-kpi__texto">Unidades bloqueadas (dañadas)</span>
        </button>
        <button type="button" className="ed-kpi" onClick={() => onIr('reclamos')}>
          <span className="ed-kpi__valor">{valor(reclamos, (d) => d.length)}</span>
          <span className="ed-kpi__texto">Reclamos pendientes de completar</span>
        </button>
        <button type="button" className={`ed-kpi ${enAlerta.length ? 'ed-kpi--alerta' : ''}`} onClick={() => onIr('inventario')}>
          <span className="ed-kpi__valor">{valor(stock, () => enAlerta.length)}</span>
          <span className="ed-kpi__texto">Productos en o bajo su stock mínimo</span>
        </button>
      </section>

      <div className="ed-grid-2">
        <section className="ed-card">
          <div className="ed-card__cab">
            <h2>Pedidos por recibir</h2>
            <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => onIr('recepciones')}>Ir a recepciones</button>
          </div>
          {(porLlegar.data || []).length === 0 ? (
            <Vacio icono="🚢" titulo="Sin pedidos por llegar" texto="Cuando un pedido aprobado esté en camino aparecerá aquí." />
          ) : (
            <ul className="ed-lista">
              {(porLlegar.data || []).slice(0, 5).map((c) => (
                <li key={c.id_compra}>
                  <div><strong>Pedido #{c.id_compra}</strong><small>{c.nombre_proveedor} · {fechaCorta(c.fecha_compra)}</small></div>
                  <Badge estado={c.estado_del_pedido} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ed-card">
          <div className="ed-card__cab">
            <h2>Stock en alerta</h2>
            <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => onIr('inventario')}>Ver inventario</button>
          </div>
          {enAlerta.length === 0 ? (
            <Vacio icono="✅" titulo="Todo en orden" texto="Ningún producto está en o bajo su stock mínimo." />
          ) : (
            <ul className="ed-lista">
              {enAlerta.slice(0, 6).map((f) => (
                <li key={f.id_producto}>
                  <div><strong>{f.nombre_producto}</strong><small>Mínimo configurado: {num(f.stock_minimo)}</small></div>
                  <Badge tono="rojo" texto={`${num(f.stock_disponible)} disp.`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
