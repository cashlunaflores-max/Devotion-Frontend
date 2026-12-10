import { useState } from 'react';
import useApi from '../hooks/useApi';
import usePaginacion from '../hooks/usePaginacion';
import { post, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';
import Badge from '../components/Badge';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import SlideOver from '../components/SlideOver';
import { Cargando, Vacio, ErrorBox, ErrorCarga } from '../components/Estados';
import RegistroRecepcion from './RegistroRecepcion';
import { fechaCorta, num } from '../utils/formato';

export default function Recepciones({ usuario, onIr }) {
  const [tab, setTab] = useState('recibir');
  const [abierta, setAbierta] = useState(null); // { idRecepcion, idCompra }

  if (abierta) {
    return <RegistroRecepcion recepcion={abierta} usuario={usuario} onVolver={() => setAbierta(null)} onIr={onIr} />;
  }

  return (
    <div className="ed-stack">
      <div className="ed-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'recibir'} className={`ed-tab ${tab === 'recibir' ? 'is-activo' : ''}`} onClick={() => setTab('recibir')}>Por recibir</button>
        <button type="button" role="tab" aria-selected={tab === 'historial'} className={`ed-tab ${tab === 'historial' ? 'is-activo' : ''}`} onClick={() => setTab('historial')}>Historial</button>
      </div>
      {tab === 'recibir' ? <PorRecibir usuario={usuario} onAbrir={setAbierta} /> : <Historial usuario={usuario} onAbrir={setAbierta} />}
    </div>
  );
}

function PorRecibir({ usuario, onAbrir }) {
  const toast = useToast();
  const compras = useApi('/api/compras', { estado: 'Por llegar' });
  const enCurso = useApi('/api/recepciones', { tipo: 'Compra', id_sede: usuario.id_sede, estado: 'Incompleto' });
  const [confirmar, setConfirmar] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const iniciar = async () => {
    setEnviando(true);
    setError('');
    try {
      const r = await post('/api/recepciones/almacen', {
        id_compra: confirmar.id_compra, id_sede: usuario.id_sede, id_usuario: usuario.id_usuario,
      });
      toast.ok(r.mensaje || 'Recepción iniciada.');
      onAbrir({ idRecepcion: r.id_recepcion, idCompra: confirmar.id_compra });
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <section className="ed-card">
        <div className="ed-card__cab"><h2>Recepciones en curso</h2><p>Ya iniciaste estas recepciones; falta registrar productos.</p></div>
        {enCurso.loading ? <Cargando /> : enCurso.error ? <ErrorCarga mensaje={enCurso.error} onReintentar={enCurso.recargar} /> :
          (enCurso.data || []).length === 0 ? <Vacio icono="✅" titulo="No hay recepciones abiertas" /> : (
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Recepción</th><th>Pedido</th><th>Fecha</th><th>Recibe</th><th>Estado</th><th /></tr></thead>
                <tbody>
                  {enCurso.data.map((r) => (
                    <tr key={r.id_recepcion}>
                      <td className="ed-num">#{r.id_recepcion}</td>
                      <td>Pedido #{r.id_compra}</td>
                      <td>{fechaCorta(r.fecha_recepcion)}</td>
                      <td>{r.usuario}</td>
                      <td><Badge estado={r.estado_recepcion} /></td>
                      <td className="ed-acciones"><button type="button" className="ed-btn ed-btn--chico ed-btn--primario" onClick={() => onAbrir({ idRecepcion: r.id_recepcion, idCompra: r.id_compra })}>Continuar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>

      <section className="ed-card">
        <div className="ed-card__cab"><h2>Pedidos por llegar</h2><p>Pedidos aprobados que aún no se reciben en el almacén.</p></div>
        {compras.loading ? <Cargando /> : compras.error ? <ErrorCarga mensaje={compras.error} onReintentar={compras.recargar} /> :
          (compras.data || []).length === 0 ? <Vacio icono="🚢" titulo="No hay pedidos por llegar" texto="Cuando el Manager apruebe un pedido aparecerá aquí." /> : (
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Pedido</th><th>Proveedor</th><th>Factura comercial</th><th>Fecha</th><th className="ed-der">Productos</th><th /></tr></thead>
                <tbody>
                  {compras.data.map((c) => (
                    <tr key={c.id_compra}>
                      <td className="ed-num">#{c.id_compra}</td>
                      <td>{c.nombre_proveedor}</td>
                      <td>{c.factura_comercial}</td>
                      <td>{fechaCorta(c.fecha_compra)}</td>
                      <td className="ed-der">{num(c.total_detalles)}</td>
                      <td className="ed-acciones"><button type="button" className="ed-btn ed-btn--chico ed-btn--primario" onClick={() => { setError(''); setConfirmar(c); }}>Iniciar recepción</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>

      {confirmar && (
        <Modal
          titulo={`Iniciar recepción del pedido #${confirmar.id_compra}`}
          onCerrar={() => !enviando && setConfirmar(null)}
          pie={(
            <>
              <button type="button" className="ed-btn ed-btn--secundario" disabled={enviando} onClick={() => setConfirmar(null)}>Cancelar</button>
              <button type="button" className="ed-btn ed-btn--primario" disabled={enviando} onClick={iniciar}>{enviando ? 'Iniciando…' : 'Iniciar recepción'}</button>
            </>
          )}
        >
          <p>El pedido de <strong>{confirmar.nombre_proveedor}</strong> pasará a <strong>Recibido</strong> y podrás registrar las series de cada producto.</p>
          <ErrorBox mensaje={error} />
        </Modal>
      )}
    </>
  );
}

function Historial({ usuario, onAbrir }) {
  const [estado, setEstado] = useState('');
  const [detalle, setDetalle] = useState(null);
  const q = useApi('/api/recepciones', { tipo: 'Compra', id_sede: usuario.id_sede, estado: estado || undefined });
  const pag = usePaginacion(q.data || []);

  return (
    <section className="ed-card">
      <div className="ed-toolbar">
        <select className="ed-select" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          <option value="Incompleto">Incompleto</option>
          <option value="Completo">Completo</option>
        </select>
      </div>
      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        pag.total === 0 ? <Vacio icono="🗂️" titulo="Sin recepciones" texto="Aún no hay recepciones con este filtro." /> : (
          <>
            <div className="ed-tabla-wrap">
              <table className="ed-tabla">
                <thead><tr><th>Recepción</th><th>Pedido</th><th>Estado del pedido</th><th>Fecha</th><th>Recibió</th><th>Estado</th><th /></tr></thead>
                <tbody>
                  {pag.visibles.map((r) => (
                    <tr key={r.id_recepcion}>
                      <td className="ed-num">#{r.id_recepcion}</td>
                      <td>#{r.id_compra}</td>
                      <td><Badge estado={r.estado_del_pedido} /></td>
                      <td>{fechaCorta(r.fecha_recepcion)}</td>
                      <td>{r.usuario}</td>
                      <td><Badge estado={r.estado_recepcion} /></td>
                      <td className="ed-acciones"><button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => setDetalle(r)}>Ver detalle</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...pag} onPagina={pag.setPagina} onPorPagina={pag.cambiarPorPagina} etiqueta="recepciones" />
          </>
        )}
      {detalle && <DetalleRecepcion recepcion={detalle} onCerrar={() => setDetalle(null)} onContinuar={() => { onAbrir({ idRecepcion: detalle.id_recepcion, idCompra: detalle.id_compra }); }} />}
    </section>
  );
}

function DetalleRecepcion({ recepcion, onCerrar, onContinuar }) {
  const q = useApi(`/api/recepciones/${recepcion.id_recepcion}/detalles`);
  return (
    <SlideOver
      titulo={`Recepción #${recepcion.id_recepcion}`}
      subtitulo={`Pedido #${recepcion.id_compra} · ${fechaCorta(recepcion.fecha_recepcion)} · ${recepcion.usuario}`}
      onCerrar={onCerrar}
      ancho="lg"
      pie={recepcion.estado_recepcion === 'Incompleto'
        ? <button type="button" className="ed-btn ed-btn--primario" onClick={onContinuar}>Continuar registro</button>
        : <button type="button" className="ed-btn ed-btn--secundario" onClick={onCerrar}>Cerrar</button>}
    >
      {q.loading ? <Cargando /> : q.error ? <ErrorCarga mensaje={q.error} onReintentar={q.recargar} /> :
        (q.data || []).length === 0 ? <Vacio icono="📋" titulo="Aún no se registró ningún producto" /> : (
          <div className="ed-tabla-wrap">
            <table className="ed-tabla">
              <thead><tr><th>Producto</th><th className="ed-der">Esperada</th><th className="ed-der">Recibida</th><th className="ed-der">Dañada</th><th className="ed-der">Faltante</th><th>Observación</th></tr></thead>
              <tbody>
                {q.data.map((d) => (
                  <tr key={d.id_detalle_recepcion}>
                    <td>{d.nombre_producto}</td>
                    <td className="ed-der">{num(d.cantidad_esperada)}</td>
                    <td className="ed-der">{num(d.cantidad_recibida)}</td>
                    <td className="ed-der">{d.cantidad_danada > 0 ? <Badge tono="rojo" texto={num(d.cantidad_danada)} /> : 0}</td>
                    <td className="ed-der">{d.cantidad_faltante > 0 ? <Badge tono="ambar" texto={num(d.cantidad_faltante)} /> : 0}</td>
                    <td>{d.observacion || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </SlideOver>
  );
}
