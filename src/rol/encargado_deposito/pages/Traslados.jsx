import { useState } from 'react';
import useApi from '../hooks/useApi';
import usePaginacion from '../hooks/usePaginacion';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import { Cargando, Vacio, ErrorCarga } from '../components/Estados';
import NuevoTraslado from './NuevoTraslado';
import DetalleTraslado from './DetalleTraslado';
import { fechaHora, num } from '../utils/formato';

export default function Traslados({ usuario }) {
  const [estado, setEstado] = useState('');
  const [creando, setCreando] = useState(false);
  const [detalleId, setDetalleId] = useState(null);
  const q = useApi('/api/traslados', { id_sede_origen: usuario.id_sede, estado: estado || undefined });
  const pag = usePaginacion(q.data || []);

  return (
    <section className="ed-card">
      <div className="ed-toolbar">
        <select className="ed-select" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          <option value="En tránsito">En tránsito</option>
          <option value="Finalizado">Finalizado</option>
        </select>
        <button type="button" className="ed-btn ed-btn--primario ed-push" onClick={() => setCreando(true)}>+ Nuevo traslado</button>
      </div>

      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        pag.total === 0 ? (
          <Vacio icono="🚚" titulo="Aún no hay traslados" texto="Crea un traslado para enviar ítems disponibles a una tienda."
            accion={<button type="button" className="ed-btn ed-btn--primario" onClick={() => setCreando(true)}>Crear traslado</button>} />
        ) : (
          <>
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Traslado</th><th>Destino</th><th>Documento</th><th>Fecha</th><th className="ed-der">Ítems</th><th>Estado</th><th>Costos</th><th /></tr></thead>
                <tbody>
                  {pag.visibles.map((t) => (
                    <tr key={t.id_movimiento}>
                      <td className="ed-num">#{t.id_movimiento}</td>
                      <td>{t.sede_destino}</td>
                      <td>{t.motivo_o_documento || '-'}</td>
                      <td>{fechaHora(t.fecha_hora)}</td>
                      <td className="ed-der">{num(t.total_items)}</td>
                      <td><Badge estado={t.estado} /></td>
                      <td>{t.tiene_costos ? <Badge estado="si" texto="Registrados" /> : <Badge tono="ambar" texto="Pendientes" />}</td>
                      <td className="ed-acciones"><button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => setDetalleId(t.id_movimiento)}>Ver detalle</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pag} onPagina={pag.setPagina} onPorPagina={pag.cambiarPorPagina} etiqueta="traslados" />
          </>
        )}

      {creando && (
        <NuevoTraslado
          usuario={usuario}
          onCerrar={() => setCreando(false)}
          onCreado={(id) => { setCreando(false); q.recargar(); setDetalleId(id); }}
        />
      )}
      {detalleId && <DetalleTraslado id={detalleId} onCerrar={() => setDetalleId(null)} onCambio={q.recargar} />}
    </section>
  );
}
