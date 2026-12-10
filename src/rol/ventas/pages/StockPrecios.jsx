import { useMemo, useState } from 'react';
import Badge from '../components/Badge';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import { SlideOver } from '../components/Modal';
import Pagination from '../components/Pagination';
import { normalizar } from '../../../utils/texto';
import { useVentas } from '../context/VentasContext';
import useCargar from '../hooks/useCargar';
import usePaginacion from '../hooks/usePaginacion';
import { listarItems, listarPrecios, listarStock } from '../services/ventasService';
import { formatoUSD } from '../utils/format';

export default function StockPrecios() {
  const { usuario, idSede } = useVentas();
  const [buscar, setBuscar] = useState('');
  const [soloAlertas, setSoloAlertas] = useState(false);
  const [producto, setProducto] = useState(null);

  const { datos, cargando, error, recargar } = useCargar(
    async (signal) => {
      const [stock, precios] = await Promise.all([listarStock({ id_sede: idSede }, signal), listarPrecios({ id_sede: idSede }, signal)]);
      // Si hubiera más de un precio por producto, se toma el más reciente (id más alto).
      const precioPorProducto = new Map();
      precios.forEach((p) => {
        const actual = precioPorProducto.get(p.id_producto);
        if (!actual || p.id_precio_producto_sede > actual.id_precio_producto_sede) precioPorProducto.set(p.id_producto, p);
      });
      return stock.map((s) => ({ ...s, precio: precioPorProducto.get(s.id_producto) ?? null }));
    },
    [idSede],
    [],
  );

  const filtrados = useMemo(() => {
    const q = normalizar(buscar);
    return (datos ?? []).filter((s) => (!q || normalizar(s.nombre_producto).includes(q)) && (!soloAlertas || s.alerta_stock_minimo));
  }, [datos, buscar, soloAlertas]);

  const paginacion = usePaginacion(filtrados, { reiniciarCon: `${buscar}|${soloAlertas}` });

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Stock y precios</h2>
          <p>Existencias y precios vigentes en {usuario.nombre_sede}. Los precios los fija el Manager.</p>
        </div>
      </div>

      <section className="vt-card">
        <div className="vt-toolbar">
          <div className="vt-search">
            <span aria-hidden="true">🔎</span>
            <input className="vt-input" placeholder="Buscar producto…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          </div>
          <label className="vt-check">
            <input type="checkbox" checked={soloAlertas} onChange={(e) => setSoloAlertas(e.target.checked)} />
            Solo alertas de reabastecimiento
          </label>
        </div>

        {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
        {cargando && <Spinner texto="Cargando stock…" />}
        {!cargando && !error && filtrados.length === 0 && <EmptyState icono="📦" titulo="No hay productos para mostrar" texto="Cuando lleguen traslados a tu tienda, el stock aparecerá aquí." />}

        {!cargando && !error && filtrados.length > 0 && (
          <>
            <div className="vt-table-wrap">
              <table className="vt-table vt-table--click">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="vt-num">Disponible</th>
                    <th className="vt-num">Reservado</th>
                    <th className="vt-num">En tránsito</th>
                    <th className="vt-num">Bloqueado</th>
                    <th className="vt-num">Mínimo</th>
                    <th className="vt-num">Precio venta</th>
                    <th className="vt-num">Precio por mayor</th>
                    <th>Alerta</th>
                  </tr>
                </thead>
                <tbody>
                  {paginacion.visibles.map((s) => (
                    <tr key={s.id_producto} onClick={() => setProducto(s)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setProducto(s)}>
                      <td>{s.nombre_producto}</td>
                      <td className="vt-num">
                        <strong>{s.stock_disponible}</strong>
                      </td>
                      <td className="vt-num">{s.stock_reservado}</td>
                      <td className="vt-num">{s.stock_en_transito}</td>
                      <td className="vt-num">{s.stock_bloqueado}</td>
                      <td className="vt-num">{s.stock_minimo || '—'}</td>
                      <td className="vt-num">{s.precio?.precio_venta_usd ? formatoUSD(s.precio.precio_venta_usd) : <Badge texto="Sin precio" tono="ambar" />}</td>
                      <td className="vt-num">{s.precio?.precio_recomendado_por_mayor_usd ? formatoUSD(s.precio.precio_recomendado_por_mayor_usd) : '—'}</td>
                      <td>{s.alerta_stock_minimo ? <Badge texto="Reabastecer" tono="rojo" /> : <Badge texto="OK" tono="verde" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination p={paginacion} etiqueta="productos" />
          </>
        )}
      </section>

      <ItemsDelProducto producto={producto} idSede={idSede} onCerrar={() => setProducto(null)} />
    </div>
  );
}

// Lista las unidades (IMEI / código) disponibles de un producto en la sede.
function ItemsDelProducto({ producto, idSede, onCerrar }) {
  const { datos, cargando, error, recargar } = useCargar(
    (signal) => (producto ? listarItems({ id_sede: idSede, id_producto: producto.id_producto, estado: 'Disponible', limite: 200 }, signal) : Promise.resolve([])),
    [producto?.id_producto, idSede],
    [],
  );
  return (
    <SlideOver abierto={Boolean(producto)} onCerrar={onCerrar} titulo={producto?.nombre_producto ?? ''} subtitulo="Unidades disponibles en tu tienda">
      {cargando && <Spinner />}
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!cargando && !error && (datos ?? []).length === 0 && <p className="vt-hint">No hay unidades disponibles de este producto.</p>}
      {!cargando && !error && (datos ?? []).length > 0 && (
        <ul className="vt-lista">
          {datos.map((i) => (
            <li key={i.id_item} className="vt-lista__item">
              <span className="vt-mono">{i.id_item}</span>
              <Badge texto={i.nombre_estado} />
            </li>
          ))}
        </ul>
      )}
    </SlideOver>
  );
}
