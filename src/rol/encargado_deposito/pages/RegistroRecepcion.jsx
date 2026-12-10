import { useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import Badge from '../components/Badge';
import { Cargando, ErrorCarga, AvisoBox } from '../components/Estados';
import FormProductoRecepcion from './FormProductoRecepcion';
import { fechaCorta, num } from '../utils/formato';

export default function RegistroRecepcion({ recepcion, usuario, onVolver, onIr }) {
  const { idRecepcion, idCompra } = recepcion;
  const cab = useApi(`/api/recepciones/${idRecepcion}`);
  const productos = useApi(`/api/compras/${idCompra}/detalles`);
  const registrados = useApi(`/api/recepciones/${idRecepcion}/detalles`);
  const [registrando, setRegistrando] = useState(null);

  // Un pedido puede repetir el producto en varias filas: se suman las unidades esperadas.
  const lista = useMemo(() => {
    const mapa = new Map();
    (productos.data || []).forEach((d) => {
      const previo = mapa.get(d.id_producto);
      mapa.set(d.id_producto, {
        id_producto: d.id_producto,
        nombre_producto: d.nombre_producto,
        esperadas: (previo?.esperadas || 0) + (d.cantidad_unidades || 0),
      });
    });
    return [...mapa.values()];
  }, [productos.data]);

  const hechos = useMemo(() => new Map((registrados.data || []).map((d) => [d.id_producto, d])), [registrados.data]);
  const cargando = cab.loading || productos.loading || registrados.loading;
  const error = cab.error || productos.error || registrados.error;
  const completa = cab.data?.estado_recepcion === 'Completo';
  const avance = lista.length ? Math.round((hechos.size / lista.length) * 100) : 0;
  const conProblemas = [...hechos.values()].some((d) => d.cantidad_danada > 0 || d.cantidad_faltante > 0);

  const recargar = () => { cab.recargar(); productos.recargar(); registrados.recargar(); };

  return (
    <div className="ed-stack">
      <button type="button" className="ed-volver" onClick={onVolver}>‹ Volver a recepciones</button>

      <section className="ed-card">
        <div className="ed-card__cab">
          <div>
            <h2>Recepción #{idRecepcion} · Pedido #{idCompra}</h2>
            {cab.data && <p>Iniciada el {fechaCorta(cab.data.fecha_recepcion)} por {cab.data.usuario}</p>}
          </div>
          {cab.data && <Badge estado={cab.data.estado_recepcion} />}
        </div>
        <div className="ed-progreso" aria-label={`Avance ${avance}%`}>
          <div className="ed-progreso__barra"><span style={{ width: `${avance}%` }} /></div>
          <small>{hechos.size} de {lista.length} productos registrados</small>
        </div>
      </section>

      {completa && (
        <AvisoBox tono="verde">
          <strong>Recepción completa.</strong> El pedido pasó a Completado y las unidades ya están en el almacén.
          {conProblemas && <> Hubo dañados o faltantes: se generaron reclamos automáticos. <button type="button" className="ed-link" onClick={() => onIr('reclamos')}>Revisar reclamos</button></>}
        </AvisoBox>
      )}

      {cargando && !cab.data ? <Cargando /> : error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : (
        <section className="ed-card">
          <div className="ed-card__cab"><h2>Productos del pedido</h2><p>Registra las series (IMEI) de cada producto. Cada producto se registra una sola vez.</p></div>
          <div className="ed-tabla-wrap">
            <table className="ed-tabla">
              <thead><tr><th>Producto</th><th className="ed-der">Esperadas</th><th className="ed-der">Recibidas</th><th className="ed-der">Dañadas</th><th className="ed-der">Faltantes</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {lista.map((p) => {
                  const h = hechos.get(p.id_producto);
                  return (
                    <tr key={p.id_producto}>
                      <td>{p.nombre_producto}</td>
                      <td className="ed-der">{num(p.esperadas)}</td>
                      <td className="ed-der">{h ? num(h.cantidad_recibida) : '-'}</td>
                      <td className="ed-der">{h ? num(h.cantidad_danada) : '-'}</td>
                      <td className="ed-der">{h ? num(h.cantidad_faltante) : '-'}</td>
                      <td>{h ? <Badge tono="verde" texto="Registrado" /> : <Badge tono="ambar" texto="Pendiente" />}</td>
                      <td className="ed-acciones">
                        {!h && !completa && <button type="button" className="ed-btn ed-btn--chico ed-btn--primario" onClick={() => setRegistrando(p)}>Registrar</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {registrando && (
        <FormProductoRecepcion
          producto={registrando}
          idRecepcion={idRecepcion}
          usuario={usuario}
          onCerrar={() => setRegistrando(null)}
          onListo={() => { setRegistrando(null); recargar(); }}
        />
      )}
    </div>
  );
}
