import { useEffect, useState } from 'react';
import Modal from './Modal';
import Badge from './Badge';
import Icon from './Icons';
import { ErrorBox, Spinner } from './States';
import { get } from '../services/managerApi';
import { fechaHora } from '../utils/format';
import { IMAGEN_POR_DEFECTO, GAMA_TONO, urlImagen, etiquetaClave, textoValor, textoAutonomia, promedio } from '../utils/fichas';

// Imagen en caja de tamaño fijo, SIN recortar (object-fit: contain). Si falla, usa la imagen por defecto.
export function ImagenProducto({ url, alt, className = '' }) {
  const [src, setSrc] = useState(urlImagen(url));
  useEffect(() => setSrc(urlImagen(url)), [url]);
  return (
    <div className={`mg-img-box ${className}`}>
      <img src={src} alt={alt || 'Producto'} loading="lazy" onError={() => src !== IMAGEN_POR_DEFECTO && setSrc(IMAGEN_POR_DEFECTO)} />
    </div>
  );
}

// GET /api/products/{id}/details  (404 = el producto todavía no tiene ficha)
export function useFicha(id, enabled = true) {
  const [st, setSt] = useState({ ficha: null, loading: enabled, error: '', sinFicha: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let vivo = true;
    setSt({ ficha: null, loading: true, error: '', sinFicha: false });
    get(`/api/products/${id}/details`)
      .then((ficha) => vivo && setSt({ ficha, loading: false, error: '', sinFicha: false }))
      .catch((e) => vivo && setSt({ ficha: null, loading: false, error: e.status === 404 ? '' : e.message, sinFicha: e.status === 404 }));
    return () => { vivo = false; };
  }, [id, enabled, tick]);
  return { ...st, reload: () => setTick((t) => t + 1) };
}

const Estrellas = ({ valor }) => (
  <span className="mg-stars" aria-label={`${valor.toFixed(1)} de 5`}>
    {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= Math.round(valor) ? 'on' : ''}>★</span>)}
  </span>
);

export default function FichaProducto({ producto, soloLectura, onClose, onEditar, onCrear }) {
  const { ficha, loading, error, sinFicha, reload } = useFicha(producto.id_producto);
  const f = ficha || {};
  const specs = Object.entries(f.ficha_tecnica || {});
  const resenias = Array.isArray(f.resenias) ? f.resenias : [];
  const prom = promedio(resenias);
  const aut = textoAutonomia(f.autonomia);

  return (
    <Modal variant="drawer" width={640} title="Ficha del producto" subtitle={`#${producto.id_producto} · ${producto.nombre_producto}`} onClose={onClose}>
      {loading && <Spinner label="Cargando ficha..." />}
      {error && <ErrorBox message={error} onRetry={reload} />}

      {sinFicha && (
        <div className="mg-ficha">
          <ImagenProducto url={null} alt={producto.nombre_producto} />
          <div className="mg-ficha-vacia">
            <strong>Este producto aún no tiene ficha técnica</strong>
            <span>{soloLectura ? 'El Manager puede crearla.' : 'Crea la ficha para agregar imagen, RAM, gama, autonomía y especificaciones.'}</span>
            {!soloLectura && <button className="mg-btn mg-btn-primary" onClick={onCrear}><Icon name="fichaMas" size={16} />Crear ficha</button>}
          </div>
        </div>
      )}

      {ficha && (
        <div className="mg-ficha">
          <ImagenProducto url={f.imagen_url} alt={f.nombre} />

          <div>
            <h3 className="mg-ficha-titulo">{f.nombre}</h3>
            <p className="mg-ficha-sub">{[f.marca, f.categoria].filter(Boolean).join(' · ')}</p>
            <div className="mg-chips">
              {f.gama && <Badge tone={GAMA_TONO[f.gama] || 'gray'}>Gama {f.gama}</Badge>}
              {f.ram && <Badge tone="blue">RAM {f.ram}</Badge>}
              {aut && <Badge tone="green">{aut}</Badge>}
              {prom !== null && <Badge tone="amber">★ {prom.toFixed(1)} ({resenias.length})</Badge>}
            </div>
          </div>

          {Array.isArray(f.campos_a_revisar) && f.campos_a_revisar.length > 0 && (
            <div className="mg-notice mg-notice-warn"><Icon name="alerta" size={16} /><span>Revisar el formato de: <strong>{f.campos_a_revisar.join(', ')}</strong>. Edita la ficha para corregirlo.</span></div>
          )}

          <section>
            <h4 className="mg-ficha-h">Especificaciones</h4>
            {specs.length === 0 ? <p className="mg-sub">Sin especificaciones registradas.</p> : (
              <dl className="mg-specs">
                {specs.map(([k, v]) => <div key={k}><dt>{etiquetaClave(k)}</dt><dd>{textoValor(v)}</dd></div>)}
              </dl>
            )}
          </section>

          <section>
            <h4 className="mg-ficha-h">Reseñas {prom !== null && <><Estrellas valor={prom} /> <span className="mg-sub-inline">{prom.toFixed(1)} / 5</span></>}</h4>
            {resenias.length === 0 ? <p className="mg-sub">Aún no hay reseñas.</p> : (
              <ul className="mg-resenias">
                {resenias.map((r, i) => (
                  <li key={i}>
                    <div><strong>{r.usuario || 'Anónimo'}</strong>{Number.isFinite(Number(r.calificacion)) && <Estrellas valor={Number(r.calificacion)} />}</div>
                    <p>{r.comentario}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <footer className="mg-ficha-meta">
            <span>Versión {f.version ?? 1}</span>
            {f.fecha_creacion && <span>Creada {fechaHora(f.fecha_creacion)}</span>}
            {f.fecha_actualizacion && <span>Actualizada {fechaHora(f.fecha_actualizacion)}</span>}
          </footer>

          {!soloLectura && (
            <div className="mg-form-actions">
              <button className="mg-btn mg-btn-primary" onClick={onEditar}><Icon name="editar" size={16} />Editar ficha</button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
