import { useState } from 'react';
import useApi from '../hooks/useApi';
import usePaginacion from '../hooks/usePaginacion';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import { Cargando, Vacio, ErrorCarga } from '../components/Estados';
import ReclamoDetalle from './ReclamoDetalle';
import ReclamoNuevo from './ReclamoNuevo';
import { fechaCorta, num, usd } from '../utils/formato';

const ESTADOS = ['Pendiente', 'En Proceso', 'Completado', 'No Resuelto', 'Abortado'];

export default function Reclamos({ usuario }) {
  const [estado, setEstado] = useState('');
  const [detalleId, setDetalleId] = useState(null);
  const [creando, setCreando] = useState(false);
  const q = useApi('/api/reclamos', { estado: estado || undefined });
  const pag = usePaginacion(q.data || []);

  return (
    <section className="ed-card">
      <div className="ed-toolbar">
        <select className="ed-select" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <button type="button" className="ed-btn ed-btn--primario ed-push" onClick={() => setCreando(true)}>+ Nuevo reclamo</button>
      </div>

      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        pag.total === 0 ? <Vacio icono="🎉" titulo="No hay reclamos" texto="Los faltantes y dañados detectados en una recepción aparecerán aquí automáticamente." /> : (
          <>
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Reclamo</th><th>Recepción</th><th>Producto</th><th>Falla</th><th>Entidad</th><th className="ed-der">Cant.</th><th className="ed-der">Monto</th><th>Estado</th><th>Fecha</th><th /></tr></thead>
                <tbody>
                  {pag.visibles.map((r) => (
                    <tr key={r.id_reclamo}>
                      <td className="ed-num">#{r.id_reclamo}</td>
                      <td>#{r.id_recepcion}</td>
                      <td>{r.nombre_producto}</td>
                      <td><Badge estado={r.tipo_fallo} /></td>
                      <td>{r.entidad_reclamada || <span className="ed-tenue">Sin completar</span>}</td>
                      <td className="ed-der">{num(r.cantidad)}</td>
                      <td className="ed-der">{usd(r.monto_reclamado_usd)}</td>
                      <td><Badge estado={r.estado_reclamo} /></td>
                      <td>{fechaCorta(r.fecha_reclamo)}</td>
                      <td className="ed-acciones"><button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => setDetalleId(r.id_reclamo)}>Gestionar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pag} onPagina={pag.setPagina} onPorPagina={pag.cambiarPorPagina} etiqueta="reclamos" />
          </>
        )}

      {detalleId && <ReclamoDetalle id={detalleId} usuario={usuario} onCerrar={() => setDetalleId(null)} onCambio={q.recargar} />}
      {creando && <ReclamoNuevo usuario={usuario} onCerrar={() => setCreando(false)} onCreado={(id) => { setCreando(false); q.recargar(); setDetalleId(id); }} />}
    </section>
  );
}
