import { useState } from 'react';
import useApi from '../hooks/useApi';
import SlideOver from '../components/SlideOver';
import { ErrorBox } from '../components/Estados';
import { post, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';

export default function ReclamoNuevo({ usuario, onCerrar, onCreado }) {
  const toast = useToast();
  const recepciones = useApi('/api/recepciones', { tipo: 'Compra', id_sede: usuario.id_sede });
  const [idRecepcion, setIdRecepcion] = useState('');
  const detalles = useApi(idRecepcion ? `/api/recepciones/${idRecepcion}/detalles` : null);
  const [f, setF] = useState({ id_producto: '', tipo_fallo: 'Dañado', entidad_reclamada: '', cantidad: '1', monto_reclamado_usd: '', descripcion: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const crear = async () => {
    setError('');
    if (!idRecepcion) return setError('Elige la recepción.');
    if (!f.id_producto) return setError('Elige el producto.');
    if (!f.entidad_reclamada.trim()) return setError('Indica el proveedor o agente al que se reclama.');
    if (!Number.isInteger(Number(f.cantidad)) || Number(f.cantidad) < 1) return setError('La cantidad debe ser mayor a 0.');
    const cuerpo = {
      id_recepcion: Number(idRecepcion), id_usuario: usuario.id_usuario, id_producto: Number(f.id_producto),
      tipo_fallo: f.tipo_fallo, entidad_reclamada: f.entidad_reclamada.trim(), cantidad: Number(f.cantidad),
    };
    if (f.monto_reclamado_usd !== '') cuerpo.monto_reclamado_usd = Number(f.monto_reclamado_usd);
    if (f.descripcion.trim()) cuerpo.descripcion = f.descripcion.trim();
    setEnviando(true);
    try {
      const r = await post('/api/reclamos', cuerpo);
      toast.ok(r.mensaje || 'Reclamo creado.');
      onCreado(r.id_reclamo);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SlideOver
      titulo="Nuevo reclamo" subtitulo="Para casos que el sistema no detectó solo" onCerrar={() => !enviando && onCerrar()}
      pie={(
        <>
          <button type="button" className="ed-btn ed-btn--secundario" disabled={enviando} onClick={onCerrar}>Cancelar</button>
          <button type="button" className="ed-btn ed-btn--primario" disabled={enviando} onClick={crear}>{enviando ? 'Guardando…' : 'Crear reclamo'}</button>
        </>
      )}
    >
      <div className="ed-field">
        <label htmlFor="rn-rec">Recepción <span className="ed-req">*</span></label>
        <select id="rn-rec" className="ed-select" value={idRecepcion} onChange={(e) => { setIdRecepcion(e.target.value); setF((x) => ({ ...x, id_producto: '' })); }}>
          <option value="">Selecciona una recepción…</option>
          {(recepciones.data || []).map((r) => <option key={r.id_recepcion} value={r.id_recepcion}>Recepción #{r.id_recepcion} · Pedido #{r.id_compra}</option>)}
        </select>
      </div>
      <div className="ed-field">
        <label htmlFor="rn-prod">Producto <span className="ed-req">*</span></label>
        <select id="rn-prod" className="ed-select" value={f.id_producto} onChange={campo('id_producto')} disabled={!idRecepcion}>
          <option value="">{idRecepcion ? 'Selecciona un producto…' : 'Primero elige la recepción'}</option>
          {(detalles.data || []).map((d) => <option key={d.id_producto} value={d.id_producto}>{d.nombre_producto}</option>)}
        </select>
      </div>
      <div className="ed-form-grid">
        <div className="ed-field"><label htmlFor="rn-tipo">Tipo de falla <span className="ed-req">*</span></label>
          <select id="rn-tipo" className="ed-select" value={f.tipo_fallo} onChange={campo('tipo_fallo')}><option>Dañado</option><option>Faltante</option></select></div>
        <div className="ed-field"><label htmlFor="rn-cant">Cantidad <span className="ed-req">*</span></label><input id="rn-cant" type="number" min="1" className="ed-input" value={f.cantidad} onChange={campo('cantidad')} /></div>
      </div>
      <div className="ed-field"><label htmlFor="rn-ent">Entidad reclamada <span className="ed-req">*</span></label><input id="rn-ent" className="ed-input" value={f.entidad_reclamada} onChange={campo('entidad_reclamada')} placeholder="Proveedor o agente logístico" /></div>
      <div className="ed-field"><label htmlFor="rn-monto">Monto reclamado (USD)</label><input id="rn-monto" type="number" min="0" step="0.01" className="ed-input ed-input--corto" value={f.monto_reclamado_usd} onChange={campo('monto_reclamado_usd')} /></div>
      <div className="ed-field"><label htmlFor="rn-desc">Descripción</label><textarea id="rn-desc" rows={3} className="ed-textarea" value={f.descripcion} onChange={campo('descripcion')} /></div>
      <ErrorBox mensaje={error} />
    </SlideOver>
  );
}
