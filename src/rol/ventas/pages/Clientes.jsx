import { useEffect, useState } from 'react';
import Badge from '../components/Badge';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import { Modal, SlideOver } from '../components/Modal';
import Pagination from '../components/Pagination';
import { useToast } from '../components/ToastProvider';
import { mensajeDeError } from '../../../utils/api';
import useCargar from '../hooks/useCargar';
import usePaginacion from '../hooks/usePaginacion';
import { crearCliente, listarClientes, listarVentas } from '../services/ventasService';
import { formatoFecha, formatoUSD } from '../utils/format';

export default function Clientes() {
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [buscar, setBuscar] = useState('');
  const [inactivos, setInactivos] = useState(false);
  const [creando, setCreando] = useState(false);
  const [seleccionado, setSeleccionado] = useState(null);

  // Espera a que el usuario termine de escribir antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => setBuscar(texto.trim()), 350);
    return () => clearTimeout(t);
  }, [texto]);

  const { datos, cargando, error, recargar } = useCargar(
    (signal) => listarClientes({ buscar: buscar || undefined, incluir_inactivos: inactivos || undefined }, signal),
    [buscar, inactivos],
    [],
  );

  const lista = datos ?? [];
  const paginacion = usePaginacion(lista, { reiniciarCon: `${buscar}|${inactivos}` });

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Clientes</h2>
          <p>Consulta clientes, su gasto del mes y si son socios preferenciales.</p>
        </div>
        <div className="vt-page-head__acciones">
          <button type="button" className="vt-btn vt-btn--primary" onClick={() => setCreando(true)}>
            + Nuevo cliente
          </button>
        </div>
      </div>

      <section className="vt-card">
        <div className="vt-toolbar">
          <div className="vt-search">
            <span aria-hidden="true">🔎</span>
            <input className="vt-input" placeholder="Buscar por nombre o NIT/CI…" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <label className="vt-check">
            <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />
            Mostrar inactivos
          </label>
        </div>

        {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
        {cargando && <Spinner texto="Cargando clientes…" />}
        {!cargando && !error && lista.length === 0 && <EmptyState icono="👥" titulo="No se encontraron clientes" texto="Los clientes nuevos también se crean solos al registrar una venta." />}

        {!cargando && !error && lista.length > 0 && (
          <>
            <div className="vt-table-wrap">
              <table className="vt-table vt-table--click">
                <thead>
                  <tr>
                    <th className="vt-num">ID</th>
                    <th>Nombre / razón social</th>
                    <th>NIT / CI</th>
                    <th className="vt-num">Gasto del mes</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {paginacion.visibles.map((c) => (
                    <tr key={c.id_cliente} onClick={() => setSeleccionado(c)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSeleccionado(c)}>
                      <td className="vt-num">{c.id_cliente}</td>
                      <td>{c.razon_social_o_nombre}</td>
                      <td>{c.nit_ci}</td>
                      <td className="vt-num">{formatoUSD(c.gasto_mes_usd)}</td>
                      <td>{c.es_socio_preferencial ? <Badge texto="Socio preferencial" tono="violeta" /> : <Badge texto="Regular" tono="gris" />}</td>
                      <td>
                        <Badge texto={c.activo ? 'Activo' : 'Inactivo'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination p={paginacion} etiqueta="clientes" />
          </>
        )}
      </section>

      {creando && (
        <NuevoCliente
          onCerrar={() => setCreando(false)}
          onCreado={() => {
            setCreando(false);
            toast.exito('Cliente registrado.');
            recargar();
          }}
        />
      )}

      <DetalleCliente cliente={seleccionado} onCerrar={() => setSeleccionado(null)} />
    </div>
  );
}

function NuevoCliente({ onCerrar, onCreado }) {
  const [nombre, setNombre] = useState('');
  const [documento, setDocumento] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  async function guardar() {
    setError('');
    if (!nombre.trim() || !documento.trim()) {
      setError('Completa el nombre y el NIT/CI.');
      return;
    }
    setGuardando(true);
    try {
      await crearCliente({ razon_social_o_nombre: nombre.trim(), nit_ci: documento.trim() });
      onCreado();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      abierto
      titulo="Nuevo cliente"
      onCerrar={guardando ? undefined : onCerrar}
      pie={
        <>
          <button type="button" className="vt-btn vt-btn--ghost" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="button" className="vt-btn vt-btn--primary" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      }
    >
      <div className="vt-form">
        <div className="vt-field">
          <label className="vt-label" htmlFor="nc-nombre">
            Nombre o razón social <span className="vt-req">*</span>
          </label>
          <input id="nc-nombre" className="vt-input" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={150} disabled={guardando} />
        </div>
        <div className="vt-field">
          <label className="vt-label" htmlFor="nc-doc">
            NIT / CI <span className="vt-req">*</span>
          </label>
          <input id="nc-doc" className="vt-input" value={documento} onChange={(e) => setDocumento(e.target.value)} maxLength={20} disabled={guardando} />
        </div>
        {error && (
          <div className="vt-alert vt-alert--error" role="alert">
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}

function DetalleCliente({ cliente, onCerrar }) {
  const { datos, cargando, error, recargar } = useCargar(
    (signal) => (cliente ? listarVentas({ id_cliente: cliente.id_cliente, limite: 10 }, signal) : Promise.resolve([])),
    [cliente?.id_cliente],
    [],
  );
  return (
    <SlideOver abierto={Boolean(cliente)} onCerrar={onCerrar} titulo={cliente?.razon_social_o_nombre ?? ''} subtitulo={cliente ? `NIT/CI ${cliente.nit_ci}` : ''}>
      {cliente && (
        <>
          <dl className="vt-detalle">
            <div>
              <dt>Gasto del mes</dt>
              <dd>
                <strong>{formatoUSD(cliente.gasto_mes_usd)}</strong>
              </dd>
            </div>
            <div>
              <dt>Tipo</dt>
              <dd>{cliente.es_socio_preferencial ? <Badge texto="Socio preferencial" tono="violeta" /> : <Badge texto="Regular" tono="gris" />}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <Badge texto={cliente.activo ? 'Activo' : 'Inactivo'} />
              </dd>
            </div>
          </dl>
          <h4 className="vt-subtitulo">Últimas compras</h4>
          {cargando && <Spinner />}
          {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
          {!cargando && !error && (datos ?? []).length === 0 && <p className="vt-hint">Este cliente aún no tiene compras.</p>}
          {!cargando && !error && (datos ?? []).length > 0 && (
            <ul className="vt-lista">
              {datos.map((v) => (
                <li key={v.id_venta} className="vt-lista__item">
                  <div>
                    <strong className="vt-mono">{v.nro_factura}</strong>
                    <small>
                      {formatoFecha(v.fecha_venta)} · {v.total_items} ítem(s) · {v.nombre_sede}
                    </small>
                  </div>
                  <strong>{formatoUSD(v.monto_total_usd)}</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SlideOver>
  );
}
