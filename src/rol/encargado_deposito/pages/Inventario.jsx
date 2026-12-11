import { useEffect, useState } from 'react';
import useApi from '../hooks/useApi';
import usePaginacion from '../hooks/usePaginacion';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import SlideOver from '../components/SlideOver';
import { Cargando, Vacio, ErrorCarga } from '../components/Estados';
import { num, sinTildes } from '../utils/formato';

const ESTADOS_ITEM = ['Disponible', 'Reservado', 'En Tránsito', 'Vendido', 'Bloqueado', 'Baja'];

export default function Inventario({ usuario }) {
  const [tab, setTab] = useState('stock');
  return (
    <div className="ed-stack">
      <div className="ed-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'stock'} className={`ed-tab ${tab === 'stock' ? 'is-activo' : ''}`} onClick={() => setTab('stock')}>Stock por producto</button>
        <button type="button" role="tab" aria-selected={tab === 'items'} className={`ed-tab ${tab === 'items' ? 'is-activo' : ''}`} onClick={() => setTab('items')}>Ítems (unidades)</button>
      </div>
      {tab === 'stock' ? <Stock usuario={usuario} /> : <Items usuario={usuario} />}
    </div>
  );
}

function Stock({ usuario }) {
  const [texto, setTexto] = useState('');
  const [soloAlertas, setSoloAlertas] = useState(false);
  const q = useApi('/api/stock', { id_sede: usuario.id_sede, solo_alertas: soloAlertas ? true : undefined });
  const filas = (q.data || []).filter((f) => sinTildes(f.nombre_producto).includes(sinTildes(texto)));
  const pag = usePaginacion(filas);

  return (
    <section className="ed-card">
      <div className="ed-toolbar">
        <input className="ed-input ed-input--buscar" placeholder="🔍 Buscar producto…" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar producto" />
        <label className="ed-check"><input type="checkbox" checked={soloAlertas} onChange={(e) => setSoloAlertas(e.target.checked)} /> Solo productos en alerta</label>
      </div>
      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        pag.total === 0 ? <Vacio icono="📦" titulo="Sin resultados" texto="No hay productos con stock registrado para este filtro." /> : (
          <>
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Producto</th><th className="ed-der">Disponible</th><th className="ed-der">Reservado</th><th className="ed-der">En tránsito</th><th className="ed-der">Bloqueado</th><th className="ed-der">Mínimo</th><th>Estado</th></tr></thead>
                <tbody>
                  {pag.visibles.map((f) => (
                    <tr key={f.id_producto}>
                      <td>{f.nombre_producto}</td>
                      <td className="ed-der"><strong>{num(f.stock_disponible)}</strong></td>
                      <td className="ed-der">{num(f.stock_reservado)}</td>
                      <td className="ed-der">{num(f.stock_en_transito)}</td>
                      <td className="ed-der">{f.stock_bloqueado > 0 ?  <Badge tono="rojo" texto={num(f.stock_bloqueado)} /> : 0}</td>
                      <td className="ed-der">{num(f.stock_minimo)}</td>
                      <td>{f.alerta_stock_minimo ? <Badge estado="alerta" texto="Reabastecer" /> : <Badge estado="ok" texto="Normal" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pag} onPagina={pag.setPagina} onPorPagina={pag.cambiarPorPagina} etiqueta="productos" />
          </>
        )}
    </section>
  );
}

function Items({ usuario }) {
  const [buscar, setBuscar] = useState('');
  const [buscarAplicado, setBuscarAplicado] = useState('');
  const [estado, setEstado] = useState('');
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(15);
  const [detalle, setDetalle] = useState(null);

  // Espera un momento antes de consultar mientras el usuario escribe.
  useEffect(() => {
    const t = setTimeout(() => { setBuscarAplicado(buscar.trim()); setPagina(1); }, 350);
    return () => clearTimeout(t);
  }, [buscar]);

  // Se pide 1 fila extra para saber si existe una página siguiente.
  const q = useApi('/api/items', {
    id_sede: usuario.id_sede,
    estado: estado || undefined,
    buscar: buscarAplicado || undefined,
    limite: porPagina + 1,
    desplazamiento: (pagina - 1) * porPagina,
  });
  const filas = (q.data || []).slice(0, porPagina);
  const hayMas = (q.data || []).length > porPagina;

  return (
    <section className="ed-card">
      <div className="ed-toolbar">
        <input className="ed-input ed-input--buscar" placeholder="🔍 Buscar por IMEI, código o producto…" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar ítem" />
        <select className="ed-select" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(1); }} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {ESTADOS_ITEM.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        filas.length === 0 && pagina === 1 ? <Vacio icono="🔎" titulo="No se encontraron ítems" texto="Prueba con otro código o cambia el estado." /> : (
          <>
            <div className="ed-tabla-wrap">
              <table className="ed-tabla ed-tabla--click">
                <thead><tr><th>Código / IMEI</th><th>Producto</th><th>Estado</th><th>Sede</th><th>Pedido</th></tr></thead>
                <tbody>
                  {filas.map((i) => (
                    <tr key={i.id_item} onClick={() => setDetalle(i)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setDetalle(i)}>
                      <td className="ed-mono">{i.id_item}</td>
                      <td>{i.nombre_producto}</td>
                      <td><Badge estado={i.nombre_estado} /></td>
                      <td>{i.nombre_sede}</td>
                      <td>#{i.id_compra}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              pagina={pagina} porPagina={porPagina} hayMas={hayMas} cantidadActual={filas.length}
              onPagina={setPagina} onPorPagina={(n) => { setPorPagina(n); setPagina(1); }} etiqueta="ítems"
            />
          </>
        )}
      {detalle && (
        <SlideOver titulo="Detalle del ítem" subtitulo={detalle.id_item} onCerrar={() => setDetalle(null)}
          pie={<button type="button" className="ed-btn ed-btn--secundario" onClick={() => setDetalle(null)}>Cerrar</button>}>
          <dl className="ed-kv">
            <dt>Código / IMEI</dt><dd className="ed-mono">{detalle.id_item}</dd>
            <dt>Producto</dt><dd>{detalle.nombre_producto}</dd>
            <dt>Estado</dt><dd><Badge estado={detalle.nombre_estado} /></dd>
            <dt>Sede actual</dt><dd>{detalle.nombre_sede}</dd>
            <dt>Pedido de origen</dt><dd>#{detalle.id_compra}</dd>
          </dl>
        </SlideOver>
      )}
    </section>
  );
}
