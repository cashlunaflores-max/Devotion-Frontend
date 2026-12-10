import { useMemo, useState } from 'react';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import { SlideOver } from '../components/Modal';
import Pagination from '../components/Pagination';
import { useVentas } from '../context/VentasContext';
import useCargar from '../hooks/useCargar';
import usePaginacion from '../hooks/usePaginacion';
import { normalizar } from '../../../utils/texto';
import { detallesVenta, listarVentas } from '../services/ventasService';
import { formatoFecha, formatoPorcentaje, formatoUSD, inicioMesISO, hoyISO, suma } from '../utils/format';

export default function HistorialVentas() {
  const { usuario, idSede } = useVentas();
  const [desde, setDesde] = useState(inicioMesISO());
  const [hasta, setHasta] = useState(hoyISO());
  const [soloMias, setSoloMias] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [seleccionada, setSeleccionada] = useState(null);

  const { datos, cargando, error, recargar } = useCargar(
    (signal) =>
      listarVentas(
        { id_sede: idSede, id_usuario: soloMias ? usuario.id_usuario : undefined, desde, hasta },
        signal,
      ),
    [idSede, usuario.id_usuario, soloMias, desde, hasta],
    [],
  );

  const filtradas = useMemo(() => {
    const q = normalizar(buscar);
    if (!q) return datos ?? [];
    return (datos ?? []).filter((v) => normalizar(`${v.nro_factura} ${v.cliente} ${v.nit_ci}`).includes(q));
  }, [datos, buscar]);

  const paginacion = usePaginacion(filtradas, { reiniciarCon: `${buscar}|${desde}|${hasta}|${soloMias}` });

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Ventas</h2>
          <p>Historial de ventas de {usuario.nombre_sede}.</p>
        </div>
        <div className="vt-page-head__resumen">
          <span>Total del período</span>
          <strong>{formatoUSD(suma(filtradas, 'monto_total_usd'))}</strong>
        </div>
      </div>

      <section className="vt-card">
        <div className="vt-toolbar">
          <div className="vt-search">
            <span aria-hidden="true">🔎</span>
            <input className="vt-input" placeholder="Buscar por factura, cliente o NIT/CI…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          </div>
          <label className="vt-field-inline">
            Desde
            <input type="date" className="vt-input" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} />
          </label>
          <label className="vt-field-inline">
            Hasta
            <input type="date" className="vt-input" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
          </label>
          <label className="vt-check">
            <input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} />
            Solo mis ventas
          </label>
        </div>

        {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
        {cargando && <Spinner texto="Cargando ventas…" />}

        {!cargando && !error && filtradas.length === 0 && (
          <EmptyState icono="🧾" titulo="No hay ventas en este filtro" texto="Prueba con otro rango de fechas o quita el filtro de búsqueda." />
        )}

        {!cargando && !error && filtradas.length > 0 && (
          <>
            <div className="vt-table-wrap">
              <table className="vt-table vt-table--click">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>NIT / CI</th>
                    <th>Vendedor</th>
                    <th className="vt-num">Ítems</th>
                    <th className="vt-num">Desc.</th>
                    <th className="vt-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {paginacion.visibles.map((v) => (
                    <tr key={v.id_venta} onClick={() => setSeleccionada(v)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSeleccionada(v)}>
                      <td className="vt-mono">{v.nro_factura}</td>
                      <td>{formatoFecha(v.fecha_venta)}</td>
                      <td>{v.cliente}</td>
                      <td>{v.nit_ci}</td>
                      <td>{v.vendedor}</td>
                      <td className="vt-num">{v.total_items}</td>
                      <td className="vt-num">{Number(v.descuento) > 0 ? formatoPorcentaje(v.descuento) : '—'}</td>
                      <td className="vt-num">
                        <strong>{formatoUSD(v.monto_total_usd)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination p={paginacion} etiqueta="ventas" />
          </>
        )}
      </section>

      <DetalleVenta venta={seleccionada} onCerrar={() => setSeleccionada(null)} />
    </div>
  );
}

function DetalleVenta({ venta, onCerrar }) {
  const { datos, cargando, error, recargar } = useCargar(
    (signal) => (venta ? detallesVenta(venta.id_venta, signal) : Promise.resolve([])),
    [venta?.id_venta],
    [],
  );

  return (
    <SlideOver abierto={Boolean(venta)} onCerrar={onCerrar} titulo={venta ? `Factura ${venta.nro_factura}` : ''} subtitulo={venta ? `Venta #${venta.id_venta}` : ''}>
      {venta && (
        <>
          <dl className="vt-detalle">
            <div>
              <dt>Cliente</dt>
              <dd>{venta.cliente}</dd>
            </div>
            <div>
              <dt>NIT / CI</dt>
              <dd>{venta.nit_ci}</dd>
            </div>
            <div>
              <dt>Fecha</dt>
              <dd>{formatoFecha(venta.fecha_venta)}</dd>
            </div>
            <div>
              <dt>Vendedor</dt>
              <dd>{venta.vendedor}</dd>
            </div>
            <div>
              <dt>Sede</dt>
              <dd>{venta.nombre_sede}</dd>
            </div>
            <div>
              <dt>Descuento</dt>
              <dd>{formatoPorcentaje(venta.descuento)}</dd>
            </div>
            <div>
              <dt>Total (USD)</dt>
              <dd>
                <strong>{formatoUSD(venta.monto_total_usd)}</strong>
              </dd>
            </div>
          </dl>

          <h4 className="vt-subtitulo">Ítems vendidos</h4>
          {cargando && <Spinner />}
          {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
          {!cargando && !error && (
            <div className="vt-table-wrap">
              <table className="vt-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Código / IMEI</th>
                    <th className="vt-num">Precio</th>
                    <th className="vt-num">Desc.</th>
                  </tr>
                </thead>
                <tbody>
                  {(datos ?? []).map((d) => (
                    <tr key={d.id_detalle_venta}>
                      <td>{d.nombre_producto}</td>
                      <td className="vt-mono">{d.id_item}</td>
                      <td className="vt-num">{formatoUSD(d.precio_unitario_venta_usd)}</td>
                      <td className="vt-num">{Number(d.descuento_unitario) > 0 ? formatoUSD(d.descuento_unitario) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </SlideOver>
  );
}
