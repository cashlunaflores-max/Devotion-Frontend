import { useEffect, useMemo, useState } from 'react';
import Badge from '../components/Badge';
import ClienteLookup, { CLIENTE_VACIO } from '../components/ClienteLookup';
import ItemSearch from '../components/ItemSearch';
import { Modal } from '../components/Modal';
import { useToast } from '../components/ToastProvider';
import { mensajeDeError } from '../../../utils/api';
import { useVentas } from '../context/VentasContext';
import {
  calcularSubtotal,
  itemsReserva,
  listarReservas,
  obtenerDescuento,
  obtenerPrecio,
  obtenerVenta,
  registrarVenta,
} from '../services/ventasService';
import { formatoFechaHora, formatoPorcentaje, formatoUSD, redondear2 } from '../utils/format';

const clavePrecio = (idProducto, porMayor) => `${porMayor ? 'M' : 'N'}-${idProducto}`;

export default function NuevaVenta() {
  const { usuario, idSede, irA } = useVentas();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [porMayor, setPorMayor] = useState(false);
  const [precios, setPrecios] = useState({}); // clave -> número | null (null = sin precio asignado)
  const [cliente, setCliente] = useState(CLIENTE_VACIO);
  const [reservasCliente, setReservasCliente] = useState([]);

  const [subtotal, setSubtotal] = useState(null);
  const [errorSubtotal, setErrorSubtotal] = useState('');
  const [calculando, setCalculando] = useState(false);
  const [pct, setPct] = useState(0);

  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorVenta, setErrorVenta] = useState('');
  const [resultado, setResultado] = useState(null);

  const idCliente = cliente.existente?.id_cliente ?? null;
  const idsProductos = useMemo(() => [...new Set(items.map((i) => i.id_producto))], [items]);
  const codigos = useMemo(() => items.map((i) => i.id_item), [items]);

  /* ---- Precio de cada producto (GET /api/ventas/precio), una vez por producto y modalidad ---- */
  useEffect(() => {
    const faltan = idsProductos.filter((id) => !(clavePrecio(id, porMayor) in precios));
    if (faltan.length === 0) return undefined;
    let activo = true;
    (async () => {
      const respuestas = await Promise.allSettled(
        faltan.map((id) => obtenerPrecio({ id_producto: id, id_sede: idSede, por_mayor: porMayor })),
      );
      if (!activo) return;
      const nuevos = {};
      let primerError = '';
      respuestas.forEach((r, i) => {
        const clave = clavePrecio(faltan[i], porMayor);
        if (r.status === 'fulfilled') {
          nuevos[clave] = Number(r.value.precio_usd);
        } else {
          nuevos[clave] = null;
          if (!primerError) primerError = mensajeDeError(r.reason);
        }
      });
      setPrecios((p) => ({ ...p, ...nuevos }));
      if (primerError) toast.error(primerError);
    })();
    return () => {
      activo = false;
    };
    // `precios` se omite a propósito: solo pedimos los que faltan al cambiar productos o modalidad.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsProductos, porMayor, idSede]);

  /* ---- Subtotal oficial (POST /api/ventas/subtotal) ---- */
  useEffect(() => {
    if (codigos.length === 0) {
      setSubtotal(null);
      setErrorSubtotal('');
      return undefined;
    }
    let activo = true;
    setCalculando(true);
    const espera = setTimeout(async () => {
      try {
        const r = await calcularSubtotal({ id_sede: idSede, items: codigos, por_mayor: porMayor });
        if (!activo) return;
        setSubtotal(Number(r.subtotal_usd));
        setErrorSubtotal('');
      } catch (e) {
        if (!activo) return;
        setSubtotal(null);
        setErrorSubtotal(mensajeDeError(e));
      } finally {
        if (activo) setCalculando(false);
      }
    }, 300);
    return () => {
      activo = false;
      clearTimeout(espera);
    };
  }, [codigos, porMayor, idSede]);

  /* ---- Descuento estimado del cliente (GET /api/clientes/{id}/descuento) ---- */
  useEffect(() => {
    if (!idCliente || subtotal === null || codigos.length === 0) {
      setPct(0);
      return undefined;
    }
    let activo = true;
    obtenerDescuento(idCliente, { subtotal_usd: subtotal, unidades: codigos.length })
      .then((r) => activo && setPct(Number(r.descuento) || 0))
      .catch(() => activo && setPct(0));
    return () => {
      activo = false;
    };
  }, [idCliente, subtotal, codigos.length]);

  /* ---- Reservas activas del cliente (para venderlas directo) ---- */
  useEffect(() => {
    if (!idCliente) {
      setReservasCliente([]);
      return undefined;
    }
    let activo = true;
    listarReservas({ id_cliente: idCliente, estado: 'Activa' })
      .then((lista) => activo && setReservasCliente(Array.isArray(lista) ? lista : []))
      .catch(() => activo && setReservasCliente([]));
    return () => {
      activo = false;
    };
  }, [idCliente]);

  /* ---- Líneas y totales (mismo redondeo que la base: precio - round(precio * %, 2)) ---- */
  const lineas = items.map((i) => {
    const precio = precios[clavePrecio(i.id_producto, porMayor)]; // undefined = cargando, null = sin precio
    const descuento = typeof precio === 'number' ? redondear2(precio * pct) : 0;
    return { ...i, precio, descuento, neto: typeof precio === 'number' ? redondear2(precio - descuento) : null };
  });
  const cargandoPrecios = lineas.some((l) => l.precio === undefined);
  const sinPrecio = lineas.some((l) => l.precio === null);
  const totalNeto = redondear2(lineas.reduce((acc, l) => acc + (l.neto ?? 0), 0));
  const descuentoTotal = redondear2(lineas.reduce((acc, l) => acc + l.descuento, 0));
  const subtotalMostrado = subtotal ?? redondear2(lineas.reduce((acc, l) => acc + (typeof l.precio === 'number' ? l.precio : 0), 0));

  const nombreCliente = cliente.existente ? cliente.existente.razon_social_o_nombre : cliente.nombre.trim();
  const clienteListo = cliente.buscado && Boolean(nombreCliente);

  let motivoBloqueo = '';
  if (items.length === 0) motivoBloqueo = 'Agrega al menos un ítem.';
  else if (!cliente.buscado) motivoBloqueo = 'Busca al cliente por NIT/CI.';
  else if (!clienteListo) motivoBloqueo = 'Escribe el nombre del cliente nuevo.';
  else if (cargandoPrecios || calculando) motivoBloqueo = 'Calculando precios…';
  else if (sinPrecio) motivoBloqueo = 'Hay productos sin precio asignado en tu sede. Quítalos o avisa al Manager.';
  const puedeConfirmar = motivoBloqueo === '';

  /* ---- Acciones ---- */
  function agregarItem(item) {
    setErrorVenta('');
    setItems((lista) =>
      lista.some((i) => i.id_item === item.id_item)
        ? lista
        : [...lista, { id_item: item.id_item, id_producto: item.id_producto, nombre_producto: item.nombre_producto }],
    );
  }

  const quitarItem = (idItem) => setItems((lista) => lista.filter((i) => i.id_item !== idItem));

  async function cargarReserva(reserva) {
    try {
      const lista = await itemsReserva(reserva.id_reserva);
      const reservados = lista.filter((i) => i.estado_item === 'Reservado');
      if (reservados.length === 0) {
        toast.info('Esa reserva ya no tiene ítems reservados.');
        return;
      }
      setItems((actual) => {
        const existentes = new Set(actual.map((i) => i.id_item));
        const nuevos = reservados
          .filter((i) => !existentes.has(i.id_item))
          .map((i) => ({ id_item: i.id_item, id_producto: i.id_producto, nombre_producto: i.nombre_producto }));
        return [...actual, ...nuevos];
      });
      toast.exito(`Se agregaron los ítems de la reserva #${reserva.id_reserva}.`);
    } catch (e) {
      toast.error(mensajeDeError(e));
    }
  }

  async function registrar() {
    setEnviando(true);
    setErrorVenta('');
    try {
      const r = await registrarVenta({
        id_sede: idSede,
        id_usuario: usuario.id_usuario,
        cliente_documento: cliente.documento.trim(),
        cliente_nombre: nombreCliente,
        items: codigos,
        por_mayor: porMayor,
      });

      const alertas = (r.avisos ?? []).filter((a) => /ALERTA/i.test(a));
      let factura = null;
      try {
        factura = (await obtenerVenta(r.id_venta)).nro_factura;
      } catch {
        // la venta ya se registró; el número de factura se puede ver luego en el historial
      }

      setConfirmando(false);
      setResultado({ id_venta: r.id_venta, mensaje: r.mensaje, factura, alertas, total: totalNeto, cliente: nombreCliente, unidades: codigos.length });
      toast.exito(`Venta ${r.id_venta} registrada.`);
      alertas.forEach((a) => toast.aviso(a));
    } catch (e) {
      const mensaje = mensajeDeError(e);
      setConfirmando(false);
      setErrorVenta(mensaje);
      toast.error(mensaje);
    } finally {
      setEnviando(false);
    }
  }

  function empezarOtra() {
    setItems([]);
    setPrecios({});
    setCliente(CLIENTE_VACIO);
    setReservasCliente([]);
    setSubtotal(null);
    setPct(0);
    setPorMayor(false);
    setErrorVenta('');
    setResultado(null);
  }

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Nueva venta</h2>
          <p>Escanea o busca los ítems, identifica al cliente y confirma.</p>
        </div>
      </div>

      <div className="vt-pos">
        <div className="vt-pos__main">
          <section className="vt-card">
            <header className="vt-card__head">
              <h3>1. Cliente</h3>
            </header>
            <div className="vt-card__body">
              <ClienteLookup valor={cliente} onChange={setCliente} disabled={enviando} />

              {reservasCliente.length > 0 && (
                <div className="vt-alert vt-alert--info vt-alert--col">
                  <strong>Este cliente tiene reservas activas</strong>
                  {reservasCliente.map((r) => (
                    <div key={r.id_reserva} className="vt-inline vt-inline--between">
                      <span>
                        Reserva #{r.id_reserva} · {r.total_items} ítem(s) · vence {formatoFechaHora(r.fecha_vencimiento)}
                      </span>
                      <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={() => cargarReserva(r)}>
                        Agregar sus ítems
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="vt-card">
            <header className="vt-card__head">
              <h3>2. Ítems</h3>
              <label className="vt-switch">
                <input type="checkbox" checked={porMayor} onChange={(e) => setPorMayor(e.target.checked)} />
                <span className="vt-switch__pista" aria-hidden="true" />
                Venta por mayor
              </label>
            </header>
            <div className="vt-card__body">
              <ItemSearch idSede={idSede} excluir={codigos} onAgregar={agregarItem} />
            </div>

            <div className="vt-card__body vt-card__body--flush">
              {items.length === 0 ? (
                <p className="vt-vacio-linea">Todavía no agregaste ítems.</p>
              ) : (
                <div className="vt-table-wrap">
                  <table className="vt-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Código / IMEI</th>
                        <th className="vt-num">Precio</th>
                        {pct > 0 && <th className="vt-num">Con descuento</th>}
                        <th aria-label="Quitar" />
                      </tr>
                    </thead>
                    <tbody>
                      {lineas.map((l) => (
                        <tr key={l.id_item}>
                          <td>{l.nombre_producto}</td>
                          <td className="vt-mono">{l.id_item}</td>
                          <td className="vt-num">
                            {l.precio === undefined && '…'}
                            {l.precio === null && <Badge texto="Sin precio" tono="rojo" />}
                            {typeof l.precio === 'number' && formatoUSD(l.precio)}
                          </td>
                          {pct > 0 && <td className="vt-num">{l.neto === null ? '—' : formatoUSD(l.neto)}</td>}
                          <td className="vt-num">
                            <button type="button" className="vt-icon-btn" onClick={() => quitarItem(l.id_item)} aria-label={`Quitar ${l.id_item}`} disabled={enviando}>
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="vt-pos__side">
          <div className="vt-resumen">
            <h3>Resumen</h3>
            <dl className="vt-resumen__filas">
              <div>
                <dt>Ítems</dt>
                <dd>{items.length}</dd>
              </div>
              <div>
                <dt>Modalidad</dt>
                <dd>{porMayor ? 'Por mayor' : 'Normal'}</dd>
              </div>
              <div>
                <dt>Subtotal</dt>
                <dd>{items.length === 0 ? '—' : formatoUSD(subtotalMostrado)}</dd>
              </div>
              <div>
                <dt>Descuento {pct > 0 && `(${formatoPorcentaje(pct)})`}</dt>
                <dd>{pct > 0 ? `− ${formatoUSD(descuentoTotal)}` : '—'}</dd>
              </div>
            </dl>

            <div className="vt-resumen__total">
              <span>Total a cobrar</span>
              <strong>{items.length === 0 || sinPrecio ? formatoUSD(0) : formatoUSD(totalNeto)}</strong>
              <small>USD · el descuento definitivo lo calcula el sistema</small>
            </div>

            {errorSubtotal && <p className="vt-resumen__error">{errorSubtotal}</p>}

            <button type="button" className="vt-btn vt-btn--success vt-btn--block vt-btn--lg" disabled={!puedeConfirmar || enviando} onClick={() => setConfirmando(true)}>
              Confirmar venta
            </button>
            {motivoBloqueo && <p className="vt-resumen__motivo">{motivoBloqueo}</p>}
          </div>

          {errorVenta && (
            <div className="vt-alert vt-alert--error" role="alert">
              {errorVenta}
            </div>
          )}
        </aside>
      </div>

      {/* Confirmación */}
      <Modal
        abierto={confirmando}
        titulo="Confirmar venta"
        onCerrar={enviando ? undefined : () => setConfirmando(false)}
        pie={
          <>
            <button type="button" className="vt-btn vt-btn--ghost" onClick={() => setConfirmando(false)} disabled={enviando}>
              Volver
            </button>
            <button type="button" className="vt-btn vt-btn--success" onClick={registrar} disabled={enviando}>
              {enviando ? 'Registrando…' : 'Registrar venta'}
            </button>
          </>
        }
      >
        <dl className="vt-detalle">
          <div>
            <dt>Cliente</dt>
            <dd>{nombreCliente}</dd>
          </div>
          <div>
            <dt>NIT / CI</dt>
            <dd>{cliente.documento}</dd>
          </div>
          <div>
            <dt>Unidades</dt>
            <dd>{items.length}</dd>
          </div>
          <div>
            <dt>Total estimado</dt>
            <dd>
              <strong>{formatoUSD(totalNeto)}</strong>
            </dd>
          </div>
        </dl>
        <p className="vt-hint">Al confirmar, los ítems pasan a Vendido y se emite la factura. Esta acción no se puede deshacer.</p>
      </Modal>

      {/* Resultado */}
      <Modal
        abierto={Boolean(resultado)}
        titulo="Venta registrada"
        onCerrar={empezarOtra}
        pie={
          <>
            <button
              type="button"
              className="vt-btn vt-btn--ghost"
              onClick={() => {
                empezarOtra();
                irA('ventas');
              }}
            >
              Ver historial
            </button>
            <button type="button" className="vt-btn vt-btn--success" onClick={empezarOtra}>
              Nueva venta
            </button>
          </>
        }
      >
        {resultado && (
          <>
            <div className="vt-exito">
              <span aria-hidden="true">✅</span>
              <div>
                <strong>{resultado.factura ? `Factura ${resultado.factura}` : `Venta #${resultado.id_venta}`}</strong>
                <p>{resultado.mensaje}</p>
              </div>
            </div>
            {resultado.alertas.map((a) => (
              <div key={a} className="vt-alert vt-alert--aviso">
                {a}
              </div>
            ))}
          </>
        )}
      </Modal>
    </div>
  );
}
