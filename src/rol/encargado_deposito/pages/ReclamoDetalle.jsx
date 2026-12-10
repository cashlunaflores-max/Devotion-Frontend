import { useEffect, useState } from 'react';
import useApi from '../hooks/useApi';
import SlideOver from '../components/SlideOver';
import Badge from '../components/Badge';
import { Cargando, ErrorBox, ErrorCarga } from '../components/Estados';
import { post, put, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';
import { fechaCorta, fechaHora, num, usd } from '../utils/formato';

// Transiciones que permite la base de datos (trigger tr_validar_transicion_reclamo).
const SIGUIENTES = {
  Pendiente: ['En Proceso', 'Abortado'],
  'En Proceso': ['Completado', 'No Resuelto', 'Abortado'],
};

export default function ReclamoDetalle({ id, usuario, onCerrar, onCambio }) {
  const toast = useToast();
  const r = useApi(`/api/reclamos/${id}`);
  const h = useApi(`/api/reclamos/${id}/historial`);
  const d = r.data;
  const opciones = SIGUIENTES[d?.estado_reclamo] || [];

  const [form, setForm] = useState({ entidad_reclamada: '', cantidad: '', monto_reclamado_usd: '', descripcion: '' });
  const [errorDetalle, setErrorDetalle] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [comentario, setComentario] = useState('');
  const [errorEstado, setErrorEstado] = useState('');
  const [cambiando, setCambiando] = useState(false);

  useEffect(() => {
    if (!d) return;
    setForm({
      entidad_reclamada: d.entidad_reclamada || '',
      cantidad: d.cantidad ?? '',
      monto_reclamado_usd: d.monto_reclamado_usd ?? '',
      descripcion: d.descripcion || '',
    });
  }, [d]);

  const refrescar = () => { r.recargar(); h.recargar(); onCambio(); };
  const campo = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const guardarDetalle = async () => {
    setErrorDetalle('');
    const cuerpo = { id_usuario: usuario.id_usuario };
    if (form.entidad_reclamada.trim()) cuerpo.entidad_reclamada = form.entidad_reclamada.trim();
    if (form.cantidad !== '') cuerpo.cantidad = Number(form.cantidad);
    if (form.monto_reclamado_usd !== '') cuerpo.monto_reclamado_usd = Number(form.monto_reclamado_usd);
    if (form.descripcion.trim()) cuerpo.descripcion = form.descripcion.trim();
    setGuardando(true);
    try {
      const res = await put(`/api/reclamos/${id}/detalle`, cuerpo);
      toast.ok(res.mensaje || 'Detalle actualizado.');
      refrescar();
    } catch (e) {
      setErrorDetalle(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async () => {
    setErrorEstado('');
    if (!nuevoEstado) return setErrorEstado('Elige el nuevo estado.');
    if (!comentario.trim()) return setErrorEstado('Todo cambio de estado requiere un comentario.');
    setCambiando(true);
    try {
      const res = await post(`/api/reclamos/${id}/estado`, { id_usuario: usuario.id_usuario, estado_nuevo: nuevoEstado, comentario: comentario.trim() });
      toast.ok(res.mensaje || 'Estado actualizado.');
      setNuevoEstado('');
      setComentario('');
      refrescar();
    } catch (e) {
      setErrorEstado(mensajeError(e));
    } finally {
      setCambiando(false);
    }
  };

  return (
    <SlideOver
      titulo={`Reclamo #${id}`} subtitulo={d ? `${d.nombre_producto} · Recepción #${d.id_recepcion}` : ''} ancho="lg" onCerrar={onCerrar}
      pie={<button type="button" className="ed-btn ed-btn--secundario" onClick={onCerrar}>Cerrar</button>}
    >
      {r.loading && !d ? <Cargando /> : r.error ? <ErrorCarga mensaje={r.error} onReintentar={r.recargar} /> : d && (
        <>
          <dl className="ed-kv">
            <dt>Estado</dt><dd><Badge estado={d.estado_reclamo} /></dd>
            <dt>Tipo de falla</dt><dd><Badge estado={d.tipo_fallo} /></dd>
            <dt>Entidad</dt><dd>{d.entidad_reclamada || '-'}</dd>
            <dt>Cantidad</dt><dd>{num(d.cantidad)}</dd>
            <dt>Monto</dt><dd>{usd(d.monto_reclamado_usd)}</dd>
            <dt>Fecha</dt><dd>{fechaCorta(d.fecha_reclamo)} · {d.usuario}</dd>
            <dt>Descripción</dt><dd>{d.descripcion || '-'}</dd>
          </dl>

          {opciones.length > 0 ? (
            <>
              <h3 className="ed-subtitulo">Completar detalle</h3>
              <div className="ed-panel">
                <div className="ed-form-grid">
                  <div className="ed-field"><label htmlFor="rd-ent">Entidad reclamada</label><input id="rd-ent" className="ed-input" value={form.entidad_reclamada} onChange={campo('entidad_reclamada')} placeholder="Proveedor o agente" /></div>
                  <div className="ed-field"><label htmlFor="rd-cant">Cantidad</label><input id="rd-cant" type="number" min="1" className="ed-input" value={form.cantidad} onChange={campo('cantidad')} /></div>
                  <div className="ed-field"><label htmlFor="rd-monto">Monto reclamado (USD)</label><input id="rd-monto" type="number" min="0" step="0.01" className="ed-input" value={form.monto_reclamado_usd} onChange={campo('monto_reclamado_usd')} /></div>
                </div>
                <div className="ed-field"><label htmlFor="rd-desc">Descripción</label><textarea id="rd-desc" rows={2} className="ed-textarea" value={form.descripcion} onChange={campo('descripcion')} /></div>
                <ErrorBox mensaje={errorDetalle} />
                <button type="button" className="ed-btn ed-btn--primario" disabled={guardando} onClick={guardarDetalle}>{guardando ? 'Guardando…' : 'Guardar detalle'}</button>
              </div>

              <h3 className="ed-subtitulo">Cambiar estado</h3>
              <div className="ed-panel">
                <div className="ed-field">
                  <label htmlFor="rd-estado">Nuevo estado</label>
                  <select id="rd-estado" className="ed-select" value={nuevoEstado} onChange={(e) => setNuevoEstado(e.target.value)}>
                    <option value="">Selecciona…</option>
                    {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="ed-field"><label htmlFor="rd-com">Comentario <span className="ed-req">*</span></label><textarea id="rd-com" rows={2} className="ed-textarea" value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Ej: Se contactó al proveedor" /></div>
                <ErrorBox mensaje={errorEstado} />
                <button type="button" className="ed-btn ed-btn--primario" disabled={cambiando} onClick={cambiarEstado}>{cambiando ? 'Actualizando…' : 'Cambiar estado'}</button>
              </div>
            </>
          ) : <p className="ed-ayuda">Este reclamo está en un estado final y ya no puede modificarse.</p>}

          <h3 className="ed-subtitulo">Historial</h3>
          {h.loading ? <Cargando /> : h.error ? <ErrorCarga mensaje={h.error} onReintentar={h.recargar} /> : (
            <ol className="ed-timeline">
              {(h.data || []).map((x) => (
                <li key={x.id_historial_reclamo}>
                  <div className="ed-timeline__cab">
                    {x.estado_anterior && <><Badge estado={x.estado_anterior} /><span>→</span></>}
                    <Badge estado={x.estado_nuevo} />
                    <small>{fechaHora(x.fecha_hora)} · {x.usuario}</small>
                  </div>
                  {x.descripcion && <p>{x.descripcion}</p>}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </SlideOver>
  );
}
