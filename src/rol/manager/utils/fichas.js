// Ayudas para las fichas extendidas (MongoDB).
export const IMAGEN_POR_DEFECTO =
  'https://pcxoarnbtncywauimbgi.supabase.co/storage/v1/object/public/imagenes-productos/Gemini_Generated_Image_204wsm204wsm204w.jpeg';

// Solo se aceptan URL http/https; si no hay (o es inválida) se usa la imagen por defecto.
export const urlImagen = (u) => (typeof u === 'string' && /^https?:\/\/\S+$/i.test(u.trim()) ? u.trim() : IMAGEN_POR_DEFECTO);

export const GAMAS = ['alta', 'media', 'baja'];
export const GAMA_TONO = { alta: 'violet', media: 'blue', baja: 'gray' };

export const etiquetaClave = (k) => {
  const t = String(k).replace(/_/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function textoValor(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (Array.isArray(v)) return v.map(textoValor).join(', ');
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${etiquetaClave(k)}: ${textoValor(x)}`).join(' · ');
  return String(v);
}

export function textoAutonomia(a) {
  if (!a || typeof a !== 'object') return '';
  const horas = a.tiempo_horas != null ? `${Number(a.tiempo_horas)} h` : '';
  if (a.bateria_propia === false) return 'Sin batería propia';
  return ['Batería propia', horas].filter(Boolean).join(' · ');
}

export const promedio = (resenias) => {
  const n = (resenias || []).map((r) => Number(r.calificacion)).filter((x) => Number.isFinite(x));
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
};

// Documento de /api/productos/mongo -> misma forma de fila que /api/productos (para reutilizar la tabla).
export const esDocMongo = (p) => p && p.producto_id !== undefined && p.id_producto === undefined;
export const normalizarMongo = (d) => ({
  id_producto: d.producto_id,
  nombre_producto: d.nombre,
  nombre_categoria: d.categoria,
  marca: d.marca,
  descripcion: [d.ram && `RAM ${d.ram}`, d.gama && `Gama ${d.gama}`, textoAutonomia(d.autonomia)].filter(Boolean).join(' · '),
  _mongo: true,
});
