import { useState } from 'react';
import Modal, { FormModal } from './Modal';
import { Field, numero, requerido } from './Field';
import { ErrorBox, Spinner } from './States';
import Icon from './Icons';
import { ImagenProducto, useFicha } from './FichaProducto';
import { post, put } from '../services/managerApi';
import { GAMAS } from '../utils/fichas';
import { sinTildes } from '../utils/format';

// Claves que el backend usa para sus propios campos: no pueden ser especificaciones libres.
const RESERVADAS = new Set(['producto_id', 'nombre', 'marca', 'categoria', 'imagen_url', 'ram', 'ram_gb', 'gama', 'autonomia', 'ficha_tecnica', 'resenias', 'version', 'fecha_creacion', 'fecha_actualizacion', 'campos_a_revisar']);
const norm = (k) => sinTildes(k).trim().replace(/\s+/g, '_');
const textoEditable = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''));
const desdeTexto = (t) => { // un valor que era objeto/arreglo vuelve a serlo
  const s = t.trim();
  if (/^[[{]/.test(s)) { try { return JSON.parse(s); } catch { /* texto normal */ } }
  return s;
};

function inicial(p, d = {}) {
  const aut = d.autonomia || {};
  return {
    nombre: d.nombre ?? p.nombre_producto ?? '',
    marca: d.marca ?? p.marca ?? '',
    categoria: d.categoria ?? p.nombre_categoria ?? '',
    imagen_url: d.imagen_url ?? '',
    ram: d.ram ?? '',
    gama: d.gama ?? '',
    bateria: aut.bateria_propia === true ? 'si' : aut.bateria_propia === false ? 'no' : '',
    horas: aut.tiempo_horas ?? '',
    specs: Object.entries(d.ficha_tecnica || {}).map(([k, v]) => ({ k, v: textoEditable(v) })),
    resenias: (d.resenias || []).map((r) => ({ usuario: r.usuario ?? '', calificacion: r.calificacion ?? '', comentario: r.comentario ?? '' })),
  };
}

function armarCuerpo(id, f) {
  const body = { producto_id: id, nombre: requerido(f.nombre, 'Nombre'), marca: requerido(f.marca, 'Marca') };
  if (f.categoria.trim()) body.categoria = f.categoria.trim();
  const img = f.imagen_url.trim();
  if (img) {
    if (!/^https?:\/\/\S+$/i.test(img)) throw new Error('La URL de la imagen debe empezar con http:// o https://');
    body.imagen_url = img;
  }
  if (f.ram.trim()) body.ram = f.ram.trim();
  if (f.gama) body.gama = f.gama;
  const horas = f.horas === '' ? null : numero(f.horas, 'Horas de autonomía', { min: 0, minExclusivo: true });
  if (f.bateria === 'no') body.autonomia = 'no';
  else if (horas) body.autonomia = `${horas} horas`;
  else if (f.bateria === 'si') body.autonomia = 'si';

  const vistas = new Set();
  f.specs.filter((r) => r.k.trim() || r.v.trim()).forEach((r) => {
    const k = requerido(r.k, 'Nombre de la especificación');
    const nk = norm(k);
    if (RESERVADAS.has(nk)) throw new Error(`"${k}" es un campo reservado: usa su casilla propia.`);
    if (vistas.has(nk)) throw new Error(`La especificación "${k}" está repetida.`);
    vistas.add(nk);
    if (!r.v.trim()) throw new Error(`Escribe el valor de "${k}" o quita la fila.`);
    body[k] = desdeTexto(r.v);
  });

  const res = f.resenias.filter((r) => r.usuario.trim() || r.comentario.trim() || r.calificacion !== '');
  if (res.length) {
    body.resenias = res.map((r, i) => {
      const comentario = r.comentario.trim();
      if (!comentario) throw new Error(`La reseña ${i + 1} necesita un comentario.`);
      const out = { usuario: r.usuario.trim() || 'Anónimo', comentario };
      if (r.calificacion !== '') {
        out.calificacion = numero(r.calificacion, `Calificación de la reseña ${i + 1}`, { min: 1 });
        if (out.calificacion > 5) throw new Error(`La calificación de la reseña ${i + 1} no puede ser mayor a 5.`);
      }
      return out;
    });
  }
  return body;
}

export default function FichaForm({ modo, producto, onClose, onDone }) {
  const editar = modo === 'editar';
  const { ficha, loading, error, reload } = useFicha(producto.id_producto, editar);
  if (editar && (loading || error)) {
    return (
      <Modal title="Editar ficha" onClose={onClose}>
        {loading ? <Spinner label="Cargando ficha..." /> : <ErrorBox message={error} onRetry={reload} />}
      </Modal>
    );
  }
  return <Formulario editar={editar} producto={producto} ficha={ficha} onClose={onClose} onDone={onDone} />;
}

function Formulario({ editar, producto, ficha, onClose, onDone }) {
  const id = producto.id_producto;
  const [f, setF] = useState(() => inicial(producto, ficha || {}));
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setFila = (lista, i, campo, valor) => setF((s) => ({ ...s, [lista]: s[lista].map((r, j) => (j === i ? { ...r, [campo]: valor } : r)) }));
  const quitar = (lista, i) => setF((s) => ({ ...s, [lista]: s[lista].filter((_, j) => j !== i) }));
  const agregar = (lista, fila) => setF((s) => ({ ...s, [lista]: [...s[lista], fila] }));

  const guardar = async () => {
    const body = armarCuerpo(id, f);
    try {
      if (editar) await put(`/api/products/${id}/details`, body);
      else await post(`/api/products/${id}/details`, body);
    } catch (e) {
      if (e.status === 409) throw new Error('Este producto ya tiene ficha. Usa el lápiz (editar) en la tabla.');
      throw e;
    }
    onDone(editar ? 'Ficha actualizada.' : 'Ficha creada.');
  };

  return (
    <FormModal
      variant="drawer" width={640}
      title={editar ? 'Editar ficha' : 'Crear ficha'}
      subtitle={editar ? 'Se reemplaza la ficha completa: lo que quites aquí se borra.' : `#${id} · ${producto.nombre_producto}`}
      onClose={onClose} onSubmit={guardar} submitLabel={editar ? 'Guardar cambios' : 'Crear ficha'}
    >
      <div className="mg-grid-2">
        <Field label="Nombre" required><input className="mg-input" value={f.nombre} onChange={set('nombre')} autoFocus /></Field>
        <Field label="Marca" required><input className="mg-input" value={f.marca} onChange={set('marca')} /></Field>
        <Field label="Categoría"><input className="mg-input" value={f.categoria} onChange={set('categoria')} /></Field>
        <Field label="Gama">
          <select className="mg-input" value={f.gama} onChange={set('gama')}>
            <option value="">Sin definir</option>
            {GAMAS.map((g) => <option key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</option>)}
          </select>
        </Field>
        <Field label="RAM" hint="Ej. 16 GB, 8192 MB, 1 TB"><input className="mg-input" value={f.ram} onChange={set('ram')} /></Field>
        <Field label="Autonomía">
          <div className="mg-inline-2">
            <select className="mg-input" value={f.bateria} onChange={set('bateria')}>
              <option value="">No aplica</option>
              <option value="si">Con batería propia</option>
              <option value="no">Sin batería propia</option>
            </select>
            <input className="mg-input" type="number" min="0" step="0.5" placeholder="Horas" value={f.horas} onChange={set('horas')} disabled={f.bateria === 'no'} />
          </div>
        </Field>
      </div>

      <Field label="URL de la imagen" hint="Si la dejas vacía se usa la imagen por defecto.">
        <input className="mg-input" value={f.imagen_url} onChange={set('imagen_url')} placeholder="https://..." />
      </Field>
      <ImagenProducto url={f.imagen_url} alt="Vista previa" className="mg-img-box-sm" />

      <div className="mg-fila-titulo"><strong>Especificaciones técnicas</strong>
        <button type="button" className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => agregar('specs', { k: '', v: '' })}><Icon name="mas" size={14} />Agregar</button>
      </div>
      {f.specs.length === 0 && <p className="mg-sub">Ej.: procesador, pantalla, almacenamiento, peso…</p>}
      {f.specs.map((r, i) => (
        <div className="mg-inline-3" key={i}>
          <input className="mg-input" placeholder="Nombre (ej. Pantalla)" value={r.k} onChange={(e) => setFila('specs', i, 'k', e.target.value)} />
          <input className="mg-input" placeholder="Valor (ej. 6.8 pulgadas)" value={r.v} onChange={(e) => setFila('specs', i, 'v', e.target.value)} />
          <button type="button" className="mg-btn-icon" onClick={() => quitar('specs', i)} aria-label="Quitar"><Icon name="cerrar" size={16} /></button>
        </div>
      ))}

      <div className="mg-fila-titulo"><strong>Reseñas</strong>
        <button type="button" className="mg-btn mg-btn-ghost mg-btn-sm" onClick={() => agregar('resenias', { usuario: '', calificacion: '', comentario: '' })}><Icon name="mas" size={14} />Agregar</button>
      </div>
      {f.resenias.map((r, i) => (
        <div className="mg-resenia-form" key={i}>
          <div className="mg-inline-3">
            <input className="mg-input" placeholder="Usuario" value={r.usuario} onChange={(e) => setFila('resenias', i, 'usuario', e.target.value)} />
            <input className="mg-input" type="number" min="1" max="5" step="0.5" placeholder="1 a 5" value={r.calificacion} onChange={(e) => setFila('resenias', i, 'calificacion', e.target.value)} />
            <button type="button" className="mg-btn-icon" onClick={() => quitar('resenias', i)} aria-label="Quitar"><Icon name="cerrar" size={16} /></button>
          </div>
          <textarea className="mg-input" rows={2} placeholder="Comentario" value={r.comentario} onChange={(e) => setFila('resenias', i, 'comentario', e.target.value)} />
        </div>
      ))}
    </FormModal>
  );
}
