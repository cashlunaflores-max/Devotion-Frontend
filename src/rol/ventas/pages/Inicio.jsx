import { useMemo } from 'react';
import Badge from '../components/Badge';
import EmptyState, { ErrorCarga, Spinner } from '../components/EmptyState';
import StatCard from '../components/StatCard';
import { useVentas } from '../context/VentasContext';
import useCargar from '../hooks/useCargar';
import { listarReservas, listarStock, listarTraslados, listarVentas } from '../services/ventasService';
import { formatoFechaHora, formatoUSD, horasHasta, hoyISO, inicioMesISO, suma, textoTiempoRestante } from '../utils/format';

export default function Inicio() {
  const { usuario, idSede, irA } = useVentas();
  const hoy = hoyISO();

  const { datos, cargando, error, recargar } = useCargar(
    async (signal) => {
      const [ventasMes, reservas, alertas, traslados] = await Promise.allSettled([
        listarVentas({ id_sede: idSede, id_usuario: usuario.id_usuario, desde: inicioMesISO(), hasta: hoy }, signal),
        listarReservas({ id_usuario: usuario.id_usuario, estado: 'Activa' }, signal),
        listarStock({ id_sede: idSede, solo_alertas: true }, signal),
        listarTraslados({ estado: 'En tránsito', id_sede_destino: idSede }, signal),
      ]);
      const valor = (r) => (r.status === 'fulfilled' ? r.value : null);
      return {
        ventasMes: valor(ventasMes),
        reservas: valor(reservas),
        alertas: valor(alertas),
        traslados: valor(traslados),
      };
    },
    [idSede, usuario.id_usuario],
  );

  const resumen = useMemo(() => {
    if (!datos) return null;
    const ventasMes = datos.ventasMes ?? [];
    const ventasHoy = ventasMes.filter((v) => String(v.fecha_venta).slice(0, 10) === hoy);
    const porVencer = (datos.reservas ?? []).filter((r) => {
      const h = horasHasta(r.fecha_vencimiento);
      return h !== null && h <= 12;
    });
    return {
      ventasHoy,
      ventasMes,
      porVencer,
      ultimas: ventasMes.slice(0, 5),
      incompleto: Object.values(datos).some((v) => v === null),
    };
  }, [datos, hoy]);

  if (cargando && !datos) return <Spinner texto="Preparando tu resumen…" />;
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />;
  if (!datos || !resumen) return null;

  const alertas = datos.alertas ?? [];
  const reservas = datos.reservas ?? [];
  const traslados = datos.traslados ?? [];

  return (
    <div className="vt-pagina-contenido">
      <div className="vt-page-head">
        <div>
          <h2>Hola, {usuario.nombre}</h2>
          <p>Así va tu día en {usuario.nombre_sede}.</p>
        </div>
        <div className="vt-page-head__acciones">
          <button type="button" className="vt-btn vt-btn--ghost" onClick={() => irA('reservas')}>
            Nueva reserva
          </button>
          <button type="button" className="vt-btn vt-btn--success" onClick={() => irA('nueva-venta')}>
            🛒 Nueva venta
          </button>
        </div>
      </div>

      {resumen.incompleto && (
        <div className="vt-alert vt-alert--aviso">
          <span>Algunos datos no se pudieron cargar. Lo que ves puede estar incompleto.</span>
          <button type="button" className="vt-btn vt-btn--ghost vt-btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="vt-stats">
        <StatCard icono="💵" tono="verde" etiqueta="Vendido hoy" valor={formatoUSD(suma(resumen.ventasHoy, 'monto_total_usd'))} nota={`${resumen.ventasHoy.length} venta(s)`} onClick={() => irA('ventas')} />
        <StatCard icono="📈" tono="azul" etiqueta="Vendido este mes" valor={formatoUSD(suma(resumen.ventasMes, 'monto_total_usd'))} nota={`${resumen.ventasMes.length} venta(s)`} onClick={() => irA('ventas')} />
        <StatCard icono="🔖" tono="ambar" etiqueta="Reservas activas" valor={reservas.length} nota={resumen.porVencer.length ? `${resumen.porVencer.length} vencen en menos de 12 h` : 'Ninguna por vencer pronto'} onClick={() => irA('reservas')} />
        <StatCard icono="🚚" tono="violeta" etiqueta="Traslados por recibir" valor={traslados.length} nota={traslados.length ? 'Llegando a tu tienda' : 'Nada en camino'} onClick={() => irA('recepciones')} />
      </div>

      <div className="vt-grid-2">
        <section className="vt-card">
          <header className="vt-card__head">
            <h3>Reabastecimiento</h3>
            <button type="button" className="vt-link" onClick={() => irA('stock')}>
              Ver stock
            </button>
          </header>
          <div className="vt-card__body">
            {alertas.length === 0 ? (
              <EmptyState icono="✅" titulo="Stock en orden" texto="Ningún producto está en o bajo su mínimo." />
            ) : (
              <ul className="vt-lista">
                {alertas.map((a) => (
                  <li key={`${a.id_sede}-${a.id_producto}`} className="vt-lista__item">
                    <div>
                      <strong>{a.nombre_producto}</strong>
                      <small>Disponibles: {a.stock_disponible} · mínimo {a.stock_minimo}</small>
                    </div>
                    <Badge texto="Reabastecer" tono="rojo" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="vt-card">
          <header className="vt-card__head">
            <h3>Reservas por vencer</h3>
            <button type="button" className="vt-link" onClick={() => irA('reservas')}>
              Ver reservas
            </button>
          </header>
          <div className="vt-card__body">
            {reservas.length === 0 ? (
              <EmptyState icono="🔖" titulo="Sin reservas activas" texto="Cuando reserves ítems para un cliente aparecerán aquí." />
            ) : (
              <ul className="vt-lista">
                {[...reservas]
                  .sort((a, b) => new Date(a.fecha_vencimiento) - new Date(b.fecha_vencimiento))
                  .slice(0, 5)
                  .map((r) => (
                    <li key={r.id_reserva} className="vt-lista__item">
                      <div>
                        <strong>{r.cliente}</strong>
                        <small>{r.total_items} ítem(s) · vence {formatoFechaHora(r.fecha_vencimiento)}</small>
                      </div>
                      <Badge texto={textoTiempoRestante(r.fecha_vencimiento)} tono={(horasHasta(r.fecha_vencimiento) ?? 99) <= 12 ? 'ambar' : 'gris'} />
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="vt-card">
        <header className="vt-card__head">
          <h3>Tus últimas ventas</h3>
          <button type="button" className="vt-link" onClick={() => irA('ventas')}>
            Ver historial
          </button>
        </header>
        <div className="vt-card__body vt-card__body--flush">
          {resumen.ultimas.length === 0 ? (
            <EmptyState icono="🧾" titulo="Aún no vendes nada este mes" texto="Tu primera venta aparecerá aquí." />
          ) : (
            <div className="vt-table-wrap">
              <table className="vt-table">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Cliente</th>
                    <th className="vt-num">Ítems</th>
                    <th className="vt-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.ultimas.map((v) => (
                    <tr key={v.id_venta}>
                      <td className="vt-mono">{v.nro_factura}</td>
                      <td>{v.cliente}</td>
                      <td className="vt-num">{v.total_items}</td>
                      <td className="vt-num">{formatoUSD(v.monto_total_usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
