import { useMemo, useState } from 'react';
import Badge from '../components/Badge';
import ClienteLookup, { CLIENTE_VACIO } from '../components/ClienteLookup';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import ItemSearch from '../components/ItemSearch';
import { Modal, SlideOver } from '../components/Modal';
import Pagination from '../components/Pagination';
import { useToast } from '../components/ToastProvider';
import { mensajeDeError } from '../../../utils/api';
import { normalizar } from '../../../utils/texto';
import { useVentas } from '../context/VentasContext';
import useCargar from '../hooks/useCargar';
import usePaginacion from '../hooks/usePaginacion';
import { cerrarReserva, crearCliente, crearReserva, itemsReserva, listarReservas } from '../services/ventasService';
import { formatoFechaHora, horasHasta, textoTiempoRestante } from '../utils/format';

const ESTADOS = ['Todas', 'Activa', 'Completada', 'Cancelada', 'Vencida'];

export default function Reservas() {
  const { usuario } = useVentas();
  const toast = useToast();

  const [estado, setEstado] = useState('Activa');
  const [soloMias, setSoloMias] = useState(true);
  const [buscar, setBuscar] = useState('');
  const [creando, setCreando] = useState(false);
  const [detalle, setDetalle] = useState(null);
  const [aCancelar, setACancelar] = useState(null);
  const [cancelando, setCancelando] = useState(false);

  // Nota: este GET primero vence las reservas expiradas y libera sus ítems (lo hace la base).
  const { datos, cargando, error, recargar } = useCargar(
    (signal) =>
      listarReservas(
        { estado: estado === 'Todas' ? undefined : estado, id_usuario: soloMias ? usuario.id_usuario : undefined },
        signal,
      ),
    [estado, soloMias, usuario.id_usuario],
    [],
  );

  const filtradas = useMemo(() => {
    const q = normalizar(buscar);
    if (!q) return datos ?? [];
    return (datos ?? []).filter((r) => normalizar(`${r.cliente} ${r.nit_ci}`).includes(q));
  }, [datos, buscar]);

  const paginacion = usePaginacion(filtradas, { reiniciarCon: `${buscar}|${estado}|${soloMias}` });

  async function confirmarCancelacion() {
    setCancelando(true);
    try {
      await cerrarReserva(aCancelar.id_reserva, 'Cancelada');
      toast.exito(`Reserva #${aCancelar.id_reserva} cancelada. Los ítems vuelven a estar disponibles.`);
      setACancelar(null);
      recargar();
    } catch (e) {
      toast.error(mensajeDeError(e));
    } finally {
      setCancelando(false);
    }
  }

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Reservas</h2>
          <p>Aparta ítems para un cliente. Por defecto duran 48 horas.</p>
        </div>
        <div className="vt-page-head__acciones">
          <button type="button" className="vt-btn vt-btn--primary" onClick={() => setCreando(true)}>
            + Nueva reserva
          </button>
        </div>
      </div>

      <section className="vt-card">
        <div className="vt-toolbar">
          <div className="vt-search">
            <span aria-hidden="true">🔎</span>
            <input className="vt-input" placeholder="Buscar por cliente o NIT/CI…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          </div>
          <select className="vt-select" value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado">
            {ESTADOS.map((e) => (
              <option key={e} value={e}>
                {e === 'Todas' ? 'Todos los estados' : e}
              </option>
            ))}
          </select>
          <label className="vt-check">
            <input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} />
            Solo mis reservas
          </label>
        </div>

        {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
        {cargando && <Spinner texto="Cargando reservas…" />}
        {!cargando && !error && filtradas.length === 0 && (
          <EmptyState icono="🔖" titulo="No hay reservas con este filtro" texto="Crea una reserva para apartar ítems a un cliente." />
        )}

        {!cargando && !error && filtradas.length > 0 && (
          <>
            <div className="vt-table-wrap">
              <table className="vt-table">
                <thead>
                  <tr>
                    <th className="vt-num">#</th>
                    <th>Cliente</th>
                    <th>NIT / CI</th>
                    <th>Vendedor</th>
                    <th>Reservada</th>
                    <th>Vence</th>
                    <th className="vt-num">Ítems</th>
                    <th>Estado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {paginacion.visibles.map((r) => {
                    const activa = r.estado_reserva === 'Activa';
                    const urgente = activa && (horasHasta(r.fecha_vencimiento) ?? 99) <= 12;
                    return (
                      <tr key={r.id_reserva}>
                        <td className="vt-num">{r.id_reserva}</td>
                        <td>{r.cliente}</td>
                        <td>{r.nit_ci}</td>
                        <td>{r.usuario}</td>
                        <td>{formatoFechaHora(r.fecha_reserva)}</td>
                        <td>
                          {formatoFechaHora(r.fecha_vencimiento)}
                          {activa && <small className={`vt-sub ${urgente ? 'vt-texto-ambar' : ''}`}>Quedan {textoTiempoRestante(r.fecha_vencimiento)}</small>}
                        </td>
                        <td className="vt-num">{r.total_items}</td>
                        <td>
                          <Badge texto={r.estado_reserva} />
                        </td>
                        <td className="vt-acciones">
                          <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={() => setDetalle(r)}>
                            Ver
                          </button>
                          {activa && (
                            <button type="button" className="vt-btn vt-btn--danger-ghost vt-btn--sm" onClick={() => setACancelar(r)}>
                              Cancelar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination p={paginacion} etiqueta="reservas" />
          </>
        )}
      </section>

      {creando && (
        <NuevaReserva
          onCerrar={() => setCreando(false)}
          onCreada={() => {
            setCreando(false);
            recargar();
          }}
        />
      )}

      <DetalleReserva reserva={detalle} onCerrar={() => setDetalle(null)} />

      <Modal
        abierto={Boolean(aCancelar)}
        titulo="Cancelar reserva"
        onCerrar={cancelando ? undefined : () => setACancelar(null)}
        pie={
          <>
            <button type="button" className="vt-btn vt-btn--ghost" onClick={() => setACancelar(null)} disabled={cancelando}>
              Volver
            </button>
            <button type="button" className="vt-btn vt-btn--danger" onClick={confirmarCancelacion} disabled={cancelando}>
              {cancelando ? 'Cancelando…' : 'Cancelar reserva'}
            </button>
          </>
        }
      >
        {aCancelar && (
          <p>
            ¿Seguro que deseas cancelar la reserva #{aCancelar.id_reserva} de <strong>{aCancelar.cliente}</strong>? Sus {aCancelar.total_items} ítem(s) volverán a estar disponibles para la venta.
          </p>
        )}
      </Modal>
    </div>
  );
}

function DetalleReserva({ reserva, onCerrar }) {
  const { datos, cargando, error, recargar } = useCargar(
    (signal) => (reserva ? itemsReserva(reserva.id_reserva, signal) : Promise.resolve([])),
    [reserva?.id_reserva],
    [],
  );
  return (
    <SlideOver abierto={Boolean(reserva)} onCerrar={onCerrar} titulo={reserva ? `Reserva #${reserva.id_reserva}` : ''} subtitulo={reserva?.cliente}>
      {reserva && (
        <>
          <dl className="vt-detalle">
            <div>
              <dt>NIT / CI</dt>
              <dd>{reserva.nit_ci}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <Badge texto={reserva.estado_reserva} />
              </dd>
            </div>
            <div>
              <dt>Reservada</dt>
              <dd>{formatoFechaHora(reserva.fecha_reserva)}</dd>
            </div>
            <div>
              <dt>Vence</dt>
              <dd>{formatoFechaHora(reserva.fecha_vencimiento)}</dd>
            </div>
            <div>
              <dt>Vendedor</dt>
              <dd>{reserva.usuario}</dd>
            </div>
          </dl>
          <h4 className="vt-subtitulo">Ítems reservados</h4>
          {cargando && <Spinner />}
          {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
          {!cargando && !error && (
            <ul className="vt-lista">
              {(datos ?? []).map((i) => (
                <li key={i.id_detalle_reserva} className="vt-lista__item">
                  <div>
                    <strong>{i.nombre_producto}</strong>
                    <small className="vt-mono">{i.id_item}</small>
                  </div>
                  <Badge texto={i.estado_item} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SlideOver>
  );
}

function NuevaReserva({ onCerrar, onCreada }) {
  const { usuario, idSede } = useVentas();
  const toast = useToast();
  const [cliente, setCliente] = useState(CLIENTE_VACIO);
  const [items, setItems] = useState([]);
  const [horas, setHoras] = useState('48');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  async function guardar() {
    setError('');
    if (!cliente.buscado) return setError('Busca al cliente por NIT/CI antes de guardar.');
    if (!cliente.existente && !cliente.nombre.trim()) return setError('Escribe el nombre del cliente nuevo.');
    if (items.length === 0) return setError('Agrega al menos un ítem a reservar.');
    const h = Number(horas);
    if (!Number.isInteger(h) || h < 1) return setError('La duración debe ser un número entero de horas (mínimo 1).');

    setGuardando(true);
    try {
      let idCliente = cliente.existente?.id_cliente;
      if (!idCliente) {
        const nuevo = await crearCliente({ razon_social_o_nombre: cliente.nombre.trim(), nit_ci: cliente.documento.trim() });
        idCliente = nuevo.id_cliente;
      }
      const r = await crearReserva({
        id_cliente: idCliente,
        id_usuario: usuario.id_usuario,
        ids_item: items.map((i) => i.id_item),
        horas: h,
      });
      toast.exito(r.mensaje || 'Reserva creada.');
      onCreada();
    } catch (e) {
      const mensaje = mensajeDeError(e);
      setError(mensaje);
      toast.error(mensaje);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <SlideOver
      abierto
      onCerrar={guardando ? undefined : onCerrar}
      titulo="Nueva reserva"
      subtitulo="Los ítems quedan apartados hasta que venza o se cancele."
      ancho={560}
      pie={
        <>
          <button type="button" className="vt-btn vt-btn--ghost" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="button" className="vt-btn vt-btn--primary" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar reserva'}
          </button>
        </>
      }
    >
      <div className="vt-form">
        <ClienteLookup valor={cliente} onChange={setCliente} disabled={guardando} textoNuevo="Cliente nuevo: se registrará al guardar la reserva." />

        <div className="vt-field">
          <label className="vt-label" htmlFor="horas">
            Duración (horas)
          </label>
          <input id="horas" className="vt-input vt-input--corto" type="number" min="1" step="1" value={horas} onChange={(e) => setHoras(e.target.value)} disabled={guardando} />
        </div>

        <div className="vt-field">
          <span className="vt-label">Ítems a reservar</span>
          <ItemSearch
            idSede={idSede}
            excluir={items.map((i) => i.id_item)}
            onAgregar={(item) => setItems((l) => [...l, { id_item: item.id_item, nombre_producto: item.nombre_producto }])}
          />
          {items.length > 0 && (
            <ul className="vt-lista vt-lista--compacta">
              {items.map((i) => (
                <li key={i.id_item} className="vt-lista__item">
                  <div>
                    <strong>{i.nombre_producto}</strong>
                    <small className="vt-mono">{i.id_item}</small>
                  </div>
                  <button type="button" className="vt-icon-btn" onClick={() => setItems((l) => l.filter((x) => x.id_item !== i.id_item))} aria-label={`Quitar ${i.id_item}`} disabled={guardando}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && (
          <div className="vt-alert vt-alert--error" role="alert">
            {error}
          </div>
        )}
      </div>
    </SlideOver>
  );
}
