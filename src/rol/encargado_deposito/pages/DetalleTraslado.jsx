import { useState } from 'react';
import useApi from '../hooks/useApi';
import usePaginacion from '../hooks/usePaginacion';
import SlideOver from '../components/SlideOver';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import { Cargando, ErrorBox, ErrorCarga, AvisoBox } from '../components/Estados';
import { post, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';
import { fechaHora, num, usd } from '../utils/formato';

export default function DetalleTraslado({ id, onCerrar, onCambio }) {
  const toast = useToast();
  const cab = useApi(`/api/traslados/${id}`);
  const items = useApi(`/api/traslados/${id}/items`);
  const [conCostos, setConCostos] = useState(null); // null = usar lo que dice el servidor
  const t = cab.data;
  const hayCostos = conCostos ?? Boolean(t?.tiene_costos);
  const costos = useApi(`/api/traslados/${id}/costos`, null, { enabled: Boolean(t) && hayCostos });
  const pag = usePaginacion(items.data || [], 15);

  const [flete, setFlete] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const registrarCostos = async () => {
    setError('');
    const valor = flete === '' ? 0 : Number(flete);
    if (Number.isNaN(valor) || valor < 0) return setError('El flete terrestre debe ser un número mayor o igual a 0.');
    setEnviando(true);
    try {
      const r = await post(`/api/traslados/${id}/costos`, { flete_terrestre_unitario: valor });
      toast.ok(r.mensaje || 'Costos registrados.');
      setConCostos(true);
      onCambio();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  const logistica = costos.data?.logistica;

  return (
    <SlideOver
      titulo={`Traslado #${id}`} subtitulo={t ? `${t.sede_origen} → ${t.sede_destino}` : ''} ancho="lg" onCerrar={onCerrar}
      pie={<button type="button" className="ed-btn ed-btn--secundario" onClick={onCerrar}>Cerrar</button>}
    >
      {cab.loading ? <Cargando /> : cab.error ? <ErrorCarga mensaje={cab.error} onReintentar={cab.recargar} /> : t && (
        <>
          <dl className="ed-kv">
            <dt>Estado</dt><dd><Badge estado={t.estado} /></dd>
            <dt>Documento</dt><dd>{t.motivo_o_documento || '-'}</dd>
            <dt>Despachó</dt><dd>{t.usuario}</dd>
            <dt>Fecha</dt><dd>{fechaHora(t.fecha_hora)}</dd>
            <dt>Total de ítems</dt><dd>{num(t.total_items)}</dd>
          </dl>

          <h3 className="ed-subtitulo">Costos de importación</h3>
          {!hayCostos ? (
            <div className="ed-panel">
              <AvisoBox>Aún no se registraron los costos. Al hacerlo, el sistema calcula arancel, IVA y los precios sugeridos de la tienda destino.</AvisoBox>
              <div className="ed-field">
                <label htmlFor="ed-flete">Flete terrestre por unidad (USD)</label>
                <input id="ed-flete" type="number" min="0" step="0.01" className="ed-input ed-input--corto" value={flete} onChange={(e) => setFlete(e.target.value)} placeholder="0.00" />
              </div>
              <ErrorBox mensaje={error} />
              <button type="button" className="ed-btn ed-btn--primario" disabled={enviando} onClick={registrarCostos}>{enviando ? 'Calculando…' : 'Registrar costos'}</button>
            </div>
          ) : costos.loading ? <Cargando /> : costos.error ? <ErrorCarga mensaje={costos.error} onReintentar={costos.recargar} /> : (
            <>
              <div className="ed-tabla-wrap">
                <table className="ed-tabla">
                  <thead><tr><th>Producto</th><th className="ed-der">Unid.</th><th className="ed-der">Flete</th><th className="ed-der">Arancel</th><th className="ed-der">IVA</th><th className="ed-der">Costo final</th></tr></thead>
                  <tbody>
                    {(costos.data?.productos || []).map((p) => (
                      <tr key={p.id_costo_producto}>
                        <td>{p.nombre_producto}</td>
                        <td className="ed-der">{num(p.unidades)}</td>
                        <td className="ed-der">{usd(p.costo_flete_terrestre_unitario_usd)}</td>
                        <td className="ed-der">{usd(p.costo_arancel_unitario_usd)}</td>
                        <td className="ed-der">{usd(p.costo_iva_unitario_usd)}</td>
                        <td className="ed-der"><strong>{usd(p.costo_producto_final_usd)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <small className="ed-ayuda">Valores unitarios en USD.</small>
              {logistica && (
                <dl className="ed-kv">
                  <dt>Flete terrestre total</dt><dd>{usd(logistica.costo_flete_terrestre_usd)} · {logistica.codigo_iso} {num(logistica.costo_flete_terrestre_origen)}</dd>
                  <dt>Aranceles totales</dt><dd>{usd(logistica.aranceles_aduaneros_usd)} · {logistica.codigo_iso} {num(logistica.aranceles_aduaneros_origen)}</dd>
                  <dt>IVA de importación</dt><dd>{usd(logistica.costo_iva_importacion_usd)} · {logistica.codigo_iso} {num(logistica.costo_iva_importacion_origen)}</dd>
                </dl>
              )}
            </>
          )}

          <h3 className="ed-subtitulo">Ítems del traslado</h3>
          {items.loading ? <Cargando /> : items.error ? <ErrorCarga mensaje={items.error} onReintentar={items.recargar} /> : (
            <>
              <div className="ed-tabla-wrap">
                <table className="ed-tabla">
                  <thead><tr><th>Código / IMEI</th><th>Producto</th><th>Estado actual</th></tr></thead>
                  <tbody>
                    {pag.visibles.map((i) => (
                      <tr key={i.id_detalle_movimiento}>
                        <td className="ed-mono">{i.id_item}</td>
                        <td>{i.nombre_producto}</td>
                        <td><Badge estado={i.estado_actual} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination {...pag} onPagina={pag.setPagina} onPorPagina={pag.cambiarPorPagina} etiqueta="ítems" />
            </>
          )}
        </>
      )}
    </SlideOver>
  );
}
