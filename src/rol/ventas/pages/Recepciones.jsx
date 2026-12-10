import { useMemo, useState } from 'react';
import Badge from '../components/Badge';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import Pagination from '../components/Pagination';
import RecepcionPanel from '../components/RecepcionPanel';
import { normalizar } from '../../../utils/texto';
import { useVentas } from '../context/VentasContext';
import useCargar from '../hooks/useCargar';
import usePaginacion from '../hooks/usePaginacion';
import { listarTraslados } from '../services/ventasService';
import { formatoFechaHora } from '../utils/format';

const PESTANAS = [
  { id: 'por-recibir', etiqueta: 'Por recibir', estado: 'en transito' },
  { id: 'recibidos', etiqueta: 'Recibidos', estado: 'finalizado' },
];

export default function Recepciones() {
  const { usuario, idSede } = useVentas();
  const [pestana, setPestana] = useState('por-recibir');
  const [seleccionado, setSeleccionado] = useState(null);

  const { datos, cargando, error, recargar } = useCargar((signal) => listarTraslados({ id_sede_destino: idSede }, signal), [idSede], []);

  const conteo = useMemo(() => {
    const c = {};
    PESTANAS.forEach((p) => {
      c[p.id] = (datos ?? []).filter((t) => normalizar(t.estado) === p.estado).length;
    });
    return c;
  }, [datos]);

  const lista = useMemo(() => {
    const estado = PESTANAS.find((p) => p.id === pestana).estado;
    return (datos ?? []).filter((t) => normalizar(t.estado) === estado);
  }, [datos, pestana]);

  const paginacion = usePaginacion(lista, { reiniciarCon: pestana });

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Recepciones</h2>
          <p>Traslados que llegan a {usuario.nombre_sede}. Registra lo que llegó para dejarlo disponible a la venta.</p>
        </div>
      </div>

      <section className="vt-card">
        <div className="vt-tabs" role="tablist">
          {PESTANAS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={pestana === p.id} className={`vt-tab ${pestana === p.id ? 'vt-tab--activa' : ''}`} onClick={() => setPestana(p.id)}>
              {p.etiqueta}
              <span className="vt-tab__contador">{conteo[p.id]}</span>
            </button>
          ))}
        </div>

        {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
        {cargando && <Spinner texto="Cargando traslados…" />}
        {!cargando && !error && lista.length === 0 && (
          <EmptyState icono="🚚" titulo={pestana === 'por-recibir' ? 'No hay traslados en camino' : 'Aún no recibes traslados'} texto={pestana === 'por-recibir' ? 'Cuando el almacén despache mercadería hacia tu tienda aparecerá aquí.' : undefined} />
        )}

        {!cargando && !error && lista.length > 0 && (
          <>
            <div className="vt-table-wrap">
              <table className="vt-table">
                <thead>
                  <tr>
                    <th className="vt-num">#</th>
                    <th>Documento</th>
                    <th>Origen</th>
                    <th>Enviado</th>
                    <th className="vt-num">Ítems</th>
                    <th>Costeo</th>
                    <th>Estado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {paginacion.visibles.map((t) => {
                    const porRecibir = normalizar(t.estado) === 'en transito';
                    return (
                      <tr key={t.id_movimiento}>
                        <td className="vt-num">{t.id_movimiento}</td>
                        <td className="vt-mono">{t.motivo_o_documento || '—'}</td>
                        <td>{t.sede_origen}</td>
                        <td>{formatoFechaHora(t.fecha_hora)}</td>
                        <td className="vt-num">{t.total_items}</td>
                        <td>{t.tiene_costos ? <Badge texto="Listo" tono="verde" /> : <Badge texto="Pendiente" tono="ambar" />}</td>
                        <td>
                          <Badge texto={t.estado} />
                        </td>
                        <td className="vt-acciones">
                          {porRecibir ? (
                            <button
                              type="button"
                              className="vt-btn vt-btn--primary vt-btn--sm"
                              disabled={!t.tiene_costos}
                              title={t.tiene_costos ? '' : 'El traslado aún no tiene los costos registrados. No se puede recibir todavía.'}
                              onClick={() => setSeleccionado(t)}
                            >
                              Recibir
                            </button>
                          ) : (
                            <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={() => setSeleccionado(t)}>
                              Ver
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination p={paginacion} etiqueta="traslados" />
          </>
        )}
      </section>

      {seleccionado && <RecepcionPanel traslado={seleccionado} onCerrar={() => setSeleccionado(null)} onActualizado={recargar} />}
    </div>
  );
}
