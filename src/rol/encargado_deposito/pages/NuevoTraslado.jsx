import { useEffect, useMemo, useState } from 'react';
import useApi from '../hooks/useApi';
import SlideOver from '../components/SlideOver';
import { Cargando, Vacio, ErrorBox, ErrorCarga } from '../components/Estados';
import { post, mensajeError } from '../services/api';
import { useToast } from '../components/Toast';

export default function NuevoTraslado({ usuario, onCerrar, onCreado }) {
  const toast = useToast();
  const sedes = useApi('/api/sedes', { tipo: 'Tienda' });
  const [destino, setDestino] = useState('');
  const [motivo, setMotivo] = useState('');
  const [buscar, setBuscar] = useState('');
  const [buscarAplicado, setBuscarAplicado] = useState('');
  const [pegado, setPegado] = useState('');
  const [seleccion, setSeleccion] = useState([]); // { id_item, nombre_producto }
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBuscarAplicado(buscar.trim()), 350);
    return () => clearTimeout(t);
  }, [buscar]);

  const disponibles = useApi('/api/items', {
    id_sede: usuario.id_sede, estado: 'Disponible', buscar: buscarAplicado || undefined, limite: 40,
  });

  const elegidos = useMemo(() => new Set(seleccion.map((s) => s.id_item)), [seleccion]);
  const lista = (disponibles.data || []).filter((i) => !elegidos.has(i.id_item));

  const resumen = useMemo(() => {
    const mapa = {};
    seleccion.forEach((s) => { mapa[s.nombre_producto] = (mapa[s.nombre_producto] || 0) + 1; });
    return Object.entries(mapa);
  }, [seleccion]);

  const agregar = (items) => setSeleccion((s) => [...s, ...items.map((i) => ({ id_item: i.id_item, nombre_producto: i.nombre_producto }))]);
  const quitar = (id) => setSeleccion((s) => s.filter((x) => x.id_item !== id));

  const agregarPegados = () => {
    const codigos = [...new Set(pegado.split(/[\n,;\t]+/).map((c) => c.trim()).filter(Boolean))].filter((c) => !elegidos.has(c));
    agregar(codigos.map((id_item) => ({ id_item, nombre_producto: 'Por verificar' })));
    setPegado('');
  };

  const crear = async () => {
    setError('');
    if (!destino) return setError('Elige la tienda de destino.');
    if (seleccion.length === 0) return setError('Agrega al menos un ítem al traslado.');
    setEnviando(true);
    try {
      const cuerpo = {
        id_usuario: usuario.id_usuario,
        id_sede_origen: usuario.id_sede,
        id_sede_destino: Number(destino),
        ids_item: seleccion.map((s) => s.id_item),
      };
      if (motivo.trim()) cuerpo.motivo_o_documento = motivo.trim();
      const r = await post('/api/traslados', cuerpo);
      toast.ok(r.mensaje || 'Traslado creado.');
      onCreado(r.id_movimiento);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SlideOver
      titulo="Nuevo traslado" subtitulo={`Desde ${usuario.nombre_sede}`} ancho="lg" onCerrar={() => !enviando && onCerrar()}
      pie={(
        <>
          <button type="button" className="ed-btn ed-btn--secundario" disabled={enviando} onClick={onCerrar}>Cancelar</button>
          <button type="button" className="ed-btn ed-btn--primario" disabled={enviando} onClick={crear}>{enviando ? 'Creando…' : `Crear traslado (${seleccion.length})`}</button>
        </>
      )}
    >
      <div className="ed-form-grid">
        <div className="ed-field">
          <label htmlFor="ed-destino">Tienda de destino <span className="ed-req">*</span></label>
          <select id="ed-destino" className="ed-select" value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Selecciona una tienda…</option>
            {(sedes.data || []).map((s) => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
          </select>
        </div>
        <div className="ed-field">
          <label htmlFor="ed-motivo">Documento o motivo</label>
          <input id="ed-motivo" className="ed-input" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej: TRASLADO-001" />
        </div>
      </div>
      {sedes.error && <ErrorCarga mensaje={sedes.error} onReintentar={sedes.recargar} />}

      <div className="ed-dos-col">
        <div className="ed-panel">
          <h3>Ítems disponibles</h3>
          <input className="ed-input" placeholder="🔍 Buscar por IMEI o producto…" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar ítems disponibles" />
          <div className="ed-seleccionable">
            {disponibles.loading ? <Cargando /> : disponibles.error ? <ErrorCarga mensaje={disponibles.error} onReintentar={disponibles.recargar} /> :
              lista.length === 0 ? <Vacio icono="📦" titulo="Sin ítems disponibles" texto="Prueba con otra búsqueda." /> : (
                <ul>
                  {lista.map((i) => (
                    <li key={i.id_item}>
                      <div><span className="ed-mono">{i.id_item}</span><small>{i.nombre_producto}</small></div>
                      <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" onClick={() => agregar([i])}>Agregar</button>
                    </li>
                  ))}
                </ul>
              )}
          </div>
          {lista.length > 1 && <button type="button" className="ed-btn ed-btn--chico ed-btn--fantasma" onClick={() => agregar(lista)}>Agregar los {lista.length} visibles</button>}
          <div className="ed-field">
            <label htmlFor="ed-pegar-traslado">Pegar códigos (uno por línea)</label>
            <textarea id="ed-pegar-traslado" className="ed-textarea" rows={2} value={pegado} onChange={(e) => setPegado(e.target.value)} />
            <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" disabled={!pegado.trim()} onClick={agregarPegados}>Agregar códigos</button>
          </div>
        </div>

        <div className="ed-panel">
          <h3>En este traslado ({seleccion.length})</h3>
          {resumen.length > 0 && (
            <div className="ed-chips">{resumen.map(([nombre, n]) => <span key={nombre} className="ed-chip">{n} × {nombre}</span>)}</div>
          )}
          <div className="ed-seleccionable">
            {seleccion.length === 0 ? <Vacio icono="🧺" titulo="Aún no agregaste ítems" /> : (
              <ul>
                {seleccion.map((s) => (
                  <li key={s.id_item}>
                    <div><span className="ed-mono">{s.id_item}</span><small>{s.nombre_producto}</small></div>
                    <button type="button" className="ed-icono-btn" onClick={() => quitar(s.id_item)} aria-label={`Quitar ${s.id_item}`}>×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <ErrorBox mensaje={error} />
    </SlideOver>
  );
}
