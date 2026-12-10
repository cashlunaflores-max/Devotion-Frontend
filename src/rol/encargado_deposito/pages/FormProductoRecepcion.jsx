import { useState } from 'react';
import SlideOver from '../components/SlideOver';
import { ErrorBox, AvisoBox } from '../components/Estados';
import { post, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';

// Registra las unidades recibidas de UN producto (el backend solo lo permite una vez por recepción).
export default function FormProductoRecepcion({ producto, idRecepcion, onCerrar, onListo }) {
  const toast = useToast();
  const [unidades, setUnidades] = useState([]); // { codigo: '', danado: false }
  const [pegado, setPegado] = useState('');
  const [cantidadAuto, setCantidadAuto] = useState('');
  const [observacion, setObservacion] = useState('');
  const [confirmaCero, setConfirmaCero] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const total = unidades.length;
  const danadas = unidades.filter((u) => u.danado).length;
  const faltantes = Math.max(0, producto.esperadas - total);
  const excede = total > producto.esperadas;

  const agregarPegados = () => {
    const codigos = pegado.split(/[\n,;\t]+/).map((c) => c.trim()).filter(Boolean);
    if (!codigos.length) return;
    setUnidades((u) => [...u, ...codigos.map((codigo) => ({ codigo, danado: false }))]);
    setPegado('');
  };

  const agregarAutomaticas = () => {
    const n = Number(cantidadAuto);
    if (!Number.isInteger(n) || n < 1) return;
    setUnidades((u) => [...u, ...Array.from({ length: n }, () => ({ codigo: '', danado: false }))]);
    setCantidadAuto('');
  };

  const cambiar = (i, campo, valor) => setUnidades((u) => u.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));
  const quitar = (i) => setUnidades((u) => u.filter((_, k) => k !== i));

  const guardar = async () => {
    setError('');
    if (excede) return setError(`Registraste ${total} unidades pero el pedido esperaba ${producto.esperadas}.`);
    const codigos = unidades.map((u) => u.codigo.trim()).filter(Boolean);
    const repetido = codigos.find((c, i) => codigos.indexOf(c) !== i);
    if (repetido) return setError(`El código "${repetido}" está repetido en la lista.`);
    if (total === 0 && !confirmaCero) return setError('Agrega al menos una unidad, o confirma que no llegó ninguna.');

    setEnviando(true);
    try {
      const cuerpo = {
        id_producto: producto.id_producto,
        identificadores: unidades.map((u) => u.codigo.trim() || null),
        danados: unidades.map((u) => u.danado),
      };
      if (observacion.trim()) cuerpo.observacion = observacion.trim();
      const r = await post(`/api/recepciones/${idRecepcion}/almacen/productos`, cuerpo);
      toast.ok(r.mensaje || 'Producto registrado en la recepción.');
      (r.avisos || []).filter((a) => a !== r.mensaje).forEach((a) => toast.aviso(a));
      onListo();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SlideOver
      titulo={`Registrar ${producto.nombre_producto}`}
      subtitulo={`Se esperan ${producto.esperadas} unidades`}
      onCerrar={() => !enviando && onCerrar()}
      ancho="lg"
      pie={(
        <>
          <button type="button" className="ed-btn ed-btn--secundario" disabled={enviando} onClick={onCerrar}>Cancelar</button>
          <button type="button" className="ed-btn ed-btn--primario" disabled={enviando} onClick={guardar}>{enviando ? 'Guardando…' : 'Guardar producto'}</button>
        </>
      )}
    >
      <div className="ed-resumen-unidades">
        <div><strong>{total}</strong><span>recibidas</span></div>
        <div><strong>{danadas}</strong><span>dañadas</span></div>
        <div className={faltantes ? 'is-alerta' : ''}><strong>{faltantes}</strong><span>faltantes</span></div>
      </div>

      {faltantes > 0 && total > 0 && <AvisoBox>Faltan {faltantes} unidades: el sistema generará un reclamo automático por el faltante.</AvisoBox>}
      {danadas > 0 && <AvisoBox>Las {danadas} unidades dañadas quedarán <strong>Bloqueadas</strong> y también generarán reclamo.</AvisoBox>}

      <div className="ed-field">
        <label htmlFor="ed-pegado">Códigos / IMEI (uno por línea)</label>
        <textarea id="ed-pegado" className="ed-textarea" rows={4} value={pegado} onChange={(e) => setPegado(e.target.value)} placeholder={'356938035643809\n356938035643810'} />
        <div className="ed-fila-botones">
          <button type="button" className="ed-btn ed-btn--secundario ed-btn--chico" onClick={agregarPegados} disabled={!pegado.trim()}>Agregar a la lista</button>
          <span className="ed-sep">o</span>
          <input className="ed-input ed-input--corto" type="number" min="1" value={cantidadAuto} onChange={(e) => setCantidadAuto(e.target.value)} placeholder="Cantidad" aria-label="Cantidad sin serie" />
          <button type="button" className="ed-btn ed-btn--secundario ed-btn--chico" onClick={agregarAutomaticas} disabled={!cantidadAuto}>Agregar sin serie</button>
        </div>
        <small className="ed-ayuda">Las unidades sin serie (accesorios) reciben un código generado por el sistema.</small>
      </div>

      {total > 0 && (
        <div className="ed-unidades">
          <div className="ed-unidades__cab"><span>Unidad</span><span>Código / IMEI</span><span>Dañada</span><span /></div>
          {unidades.map((u, i) => (
            <div className="ed-unidades__fila" key={i}>
              <span className="ed-num">{i + 1}</span>
              <input className="ed-input" value={u.codigo} onChange={(e) => cambiar(i, 'codigo', e.target.value)} placeholder="Se generará automáticamente" aria-label={`Código de la unidad ${i + 1}`} />
              <label className="ed-check"><input type="checkbox" checked={u.danado} onChange={(e) => cambiar(i, 'danado', e.target.checked)} /> Dañada</label>
              <button type="button" className="ed-icono-btn" onClick={() => quitar(i)} aria-label={`Quitar unidad ${i + 1}`}>×</button>
            </div>
          ))}
        </div>
      )}

      {total === 0 && (
        <label className="ed-check ed-check--bloque">
          <input type="checkbox" checked={confirmaCero} onChange={(e) => setConfirmaCero(e.target.checked)} />
          Confirmo que no llegó ninguna unidad de este producto (se reclamará todo como faltante).
        </label>
      )}

      <div className="ed-field">
        <label htmlFor="ed-obs">Observación (opcional)</label>
        <textarea id="ed-obs" className="ed-textarea" rows={2} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Ej: una unidad llegó con la pantalla rota" />
      </div>

      <AvisoBox tono="azul">Cada producto se registra una sola vez por recepción. Revisa la lista antes de guardar.</AvisoBox>
      <ErrorBox mensaje={error} />
    </SlideOver>
  );
}
