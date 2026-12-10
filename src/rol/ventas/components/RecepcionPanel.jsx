import { useEffect, useMemo, useState } from 'react';
import { mensajeDeError } from '../../../utils/api';
import { normalizar } from '../../../utils/texto';
import useCargar from '../hooks/useCargar';
import {
  detallesRecepcion,
  iniciarRecepcionTienda,
  itemsTraslado,
  registrarProductoTienda,
} from '../services/ventasService';
import { useVentas } from '../context/VentasContext';
import Badge from './Badge';
import { ErrorCarga, Spinner } from './EmptyState';
import { SlideOver } from './Modal';
import { useToast } from './ToastProvider';

/*
  Recepción en tienda de un traslado:
  1. POST /api/recepciones/tienda            → abre la recepción (si el traslado aún no tiene una)
  2. POST /api/recepciones/{id}/tienda/productos → una vez por producto, con los códigos que llegaron
  Los ítems que NO se marquen como "llegó" quedan En Tránsito (faltantes).
*/
export default function RecepcionPanel({ traslado, onCerrar, onActualizado }) {
  const { usuario, idSede } = useVentas();
  const toast = useToast();
  const soloLectura = normalizar(traslado.estado) === 'finalizado';

  const { datos, cargando, error, recargar } = useCargar((signal) => itemsTraslado(traslado.id_movimiento, signal), [traslado.id_movimiento]);

  const [marcas, setMarcas] = useState({}); // id_item -> { llego, danado }
  const [observaciones, setObservaciones] = useState({}); // id_producto -> texto
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState('');

  // Ítems que todavía están en camino (los demás ya llegaron en una recepción parcial).
  const pendientes = useMemo(() => (datos ?? []).filter((i) => normalizar(i.estado_actual) === 'en transito'), [datos]);

  useEffect(() => {
    const inicial = {};
    pendientes.forEach((i) => {
      inicial[i.id_item] = { llego: true, danado: false };
    });
    setMarcas(inicial);
  }, [pendientes]);

  const grupos = useMemo(() => {
    const mapa = new Map();
    pendientes.forEach((i) => {
      if (!mapa.has(i.id_producto)) mapa.set(i.id_producto, { id_producto: i.id_producto, nombre: i.nombre_producto, items: [] });
      mapa.get(i.id_producto).items.push(i);
    });
    return [...mapa.values()];
  }, [pendientes]);

  const resumen = useMemo(() => {
    let llegaron = 0;
    let danados = 0;
    pendientes.forEach((i) => {
      const m = marcas[i.id_item];
      if (m?.llego) {
        llegaron += 1;
        if (m.danado) danados += 1;
      }
    });
    return { llegaron, danados, faltantes: pendientes.length - llegaron };
  }, [pendientes, marcas]);

  const cambiar = (idItem, campo, valor) =>
    setMarcas((m) => {
      const actual = { ...m[idItem], [campo]: valor };
      if (campo === 'llego' && !valor) actual.danado = false;
      return { ...m, [idItem]: actual };
    });

  const marcarTodos = (llego) =>
    setMarcas((m) => Object.fromEntries(Object.entries(m).map(([id, v]) => [id, { llego, danado: llego ? v.danado : false }])));

  async function confirmar() {
    setEnviando(true);
    setErrorEnvio('');
    try {
      let idRecepcion = traslado.id_recepcion;
      const yaRegistrados = new Set();

      if (idRecepcion) {
        // Recepción iniciada antes (por ejemplo, se cortó la conexión a la mitad): se continúa.
        const detalles = await detallesRecepcion(idRecepcion);
        detalles.forEach((d) => yaRegistrados.add(d.id_producto));
      } else {
        const r = await iniciarRecepcionTienda({
          id_movimiento: traslado.id_movimiento,
          id_sede: idSede,
          id_usuario: usuario.id_usuario,
        });
        idRecepcion = r.id_recepcion;
      }

      for (const grupo of grupos) {
        if (yaRegistrados.has(grupo.id_producto)) continue;
        const llegados = grupo.items.filter((i) => marcas[i.id_item]?.llego);
        const cuerpo = {
          id_producto: grupo.id_producto,
          ids_item: llegados.map((i) => i.id_item),
        };
        if (llegados.length > 0) cuerpo.danados = llegados.map((i) => Boolean(marcas[i.id_item]?.danado));
        const obs = (observaciones[grupo.id_producto] ?? '').trim();
        if (obs) cuerpo.observacion = obs;
        // eslint-disable-next-line no-await-in-loop
        await registrarProductoTienda(idRecepcion, cuerpo);
      }

      toast.exito('Recepción registrada correctamente.');
      onActualizado();
      onCerrar();
    } catch (e) {
      const mensaje = mensajeDeError(e);
      setErrorEnvio(mensaje);
      toast.error(mensaje);
      onActualizado(); // refresca la lista: la recepción pudo quedar iniciada
    } finally {
      setEnviando(false);
    }
  }

  const pie = soloLectura ? (
    <button type="button" className="vt-btn vt-btn--ghost" onClick={onCerrar}>
      Cerrar
    </button>
  ) : (
    <>
      <button type="button" className="vt-btn vt-btn--ghost" onClick={onCerrar} disabled={enviando}>
        Cancelar
      </button>
      <button type="button" className="vt-btn vt-btn--success" onClick={confirmar} disabled={enviando || cargando || pendientes.length === 0}>
        {enviando ? 'Registrando…' : 'Confirmar recepción'}
      </button>
    </>
  );

  return (
    <SlideOver
      abierto
      onCerrar={enviando ? undefined : onCerrar}
      titulo={`Traslado #${traslado.id_movimiento}`}
      subtitulo={`${traslado.sede_origen} → ${traslado.sede_destino}${traslado.motivo_o_documento ? ` · ${traslado.motivo_o_documento}` : ''}`}
      ancho={600}
      pie={pie}
    >
      {cargando && <Spinner texto="Cargando ítems del traslado…" />}
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}

      {!cargando && !error && soloLectura && (
        <>
          <div className="vt-alert vt-alert--info">Este traslado ya fue recibido. Aquí ves el estado actual de cada ítem.</div>
          <table className="vt-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Código / IMEI</th>
                <th>Estado actual</th>
              </tr>
            </thead>
            <tbody>
              {(datos ?? []).map((i) => (
                <tr key={i.id_detalle_movimiento}>
                  <td>{i.nombre_producto}</td>
                  <td className="vt-mono">{i.id_item}</td>
                  <td>
                    <Badge texto={i.estado_actual} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {!cargando && !error && !soloLectura && (
        <>
          {pendientes.length === 0 ? (
            <div className="vt-alert vt-alert--info">No quedan ítems en tránsito en este traslado.</div>
          ) : (
            <>
              <p className="vt-hint">
                Marca los ítems que llegaron físicamente a tu tienda. Si alguno llegó dañado, márcalo: quedará bloqueado y se generará un reclamo.
              </p>
              <div className="vt-inline vt-inline--wrap">
                <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={() => marcarTodos(true)}>
                  Marcar todos como recibidos
                </button>
                <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={() => marcarTodos(false)}>
                  Desmarcar todos
                </button>
              </div>

              {grupos.map((g) => (
                <section key={g.id_producto} className="vt-grupo">
                  <h4>
                    {g.nombre} <span className="vt-grupo__cant">{g.items.length} u.</span>
                  </h4>
                  <ul className="vt-checklist">
                    {g.items.map((i) => {
                      const m = marcas[i.id_item] ?? { llego: true, danado: false };
                      return (
                        <li key={i.id_item} className={m.llego ? '' : 'vt-checklist__falta'}>
                          <label className="vt-check">
                            <input type="checkbox" checked={m.llego} onChange={(e) => cambiar(i.id_item, 'llego', e.target.checked)} />
                            <span className="vt-mono">{i.id_item}</span>
                          </label>
                          <label className={`vt-check vt-check--danger ${m.llego ? '' : 'vt-check--off'}`}>
                            <input type="checkbox" checked={m.danado} disabled={!m.llego} onChange={(e) => cambiar(i.id_item, 'danado', e.target.checked)} />
                            Dañado
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  <input
                    className="vt-input"
                    placeholder="Observación (opcional)"
                    value={observaciones[g.id_producto] ?? ''}
                    onChange={(e) => setObservaciones((o) => ({ ...o, [g.id_producto]: e.target.value }))}
                  />
                </section>
              ))}

              <div className="vt-resumen-recepcion">
                <span>
                  <strong>{resumen.llegaron}</strong> recibidos
                </span>
                <span className={resumen.danados ? 'vt-texto-rojo' : ''}>
                  <strong>{resumen.danados}</strong> dañados
                </span>
                <span className={resumen.faltantes ? 'vt-texto-ambar' : ''}>
                  <strong>{resumen.faltantes}</strong> faltantes
                </span>
              </div>
              {resumen.faltantes > 0 && (
                <div className="vt-alert vt-alert--aviso">Los ítems faltantes seguirán En Tránsito y no podrás venderlos hasta que lleguen.</div>
              )}
            </>
          )}
          {errorEnvio && (
            <div className="vt-alert vt-alert--error" role="alert">
              {errorEnvio}
            </div>
          )}
        </>
      )}
    </SlideOver>
  );
}
