import { useEffect, useRef, useState } from 'react';
import { ApiError, esAbort, mensajeDeError } from '../../../utils/api';
import { listarItems, obtenerItem } from '../services/ventasService';
import Badge from './Badge';
import { useToast } from './ToastProvider';

/*
  Buscador de ítems (unidades físicas) de UNA sede.
  - Escribe 2+ letras: busca por IMEI/código o por nombre del producto.
  - Enter: trata el texto como código exacto (ideal para lector de códigos de barras).
  `excluir`: códigos que ya están en la lista (se muestran como "En la lista").
*/
export default function ItemSearch({ idSede, estado = 'Disponible', excluir = [], onAgregar, placeholder }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const consulta = texto.trim();
    if (consulta.length < 2) {
      setResultados([]);
      setError('');
      setBuscando(false);
      return undefined;
    }
    const control = new AbortController();
    setBuscando(true);
    const espera = setTimeout(async () => {
      try {
        const lista = await listarItems({ id_sede: idSede, estado, buscar: consulta, limite: 20 }, control.signal);
        setResultados(Array.isArray(lista) ? lista : []);
        setError('');
      } catch (e) {
        if (esAbort(e)) return;
        setResultados([]);
        setError(mensajeDeError(e));
      } finally {
        if (!control.signal.aborted) setBuscando(false);
      }
    }, 300);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [texto, idSede, estado]);

  function agregar(item) {
    if (excluir.includes(item.id_item)) {
      toast.info('Ese ítem ya está en la lista.');
      return;
    }
    onAgregar(item);
    setTexto('');
    setResultados([]);
    inputRef.current?.focus();
  }

  async function alPresionarEnter(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const codigo = texto.trim();
    if (!codigo) return;
    try {
      const item = await obtenerItem(codigo);
      if (item.id_sede !== idSede) {
        toast.error(`El ítem ${item.id_item} está en otra sede (${item.nombre_sede}).`);
      } else if (item.nombre_estado !== estado) {
        toast.error(`El ítem ${item.id_item} no está ${estado.toLowerCase()} (estado actual: ${item.nombre_estado}).`);
      } else {
        agregar(item);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        if (resultados.length === 1) agregar(resultados[0]);
        else toast.info('No existe un ítem con ese código. Elige uno de la lista de resultados.');
      } else {
        toast.error(mensajeDeError(err));
      }
    }
  }

  return (
    <div className="vt-buscaritem">
      <div className="vt-search">
        <span aria-hidden="true">🔎</span>
        <input
          ref={inputRef}
          className="vt-input"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alPresionarEnter}
          placeholder={placeholder ?? 'Escanea el IMEI o busca por nombre del producto…'}
          aria-label="Buscar ítem"
        />
      </div>

      {buscando && <p className="vt-hint">Buscando…</p>}
      {error && <p className="vt-error">{error}</p>}
      {!buscando && !error && texto.trim().length >= 2 && resultados.length === 0 && (
        <p className="vt-hint">No hay ítems {estado.toLowerCase()}s que coincidan en tu sede.</p>
      )}

      {resultados.length > 0 && (
        <ul className="vt-resultados">
          {resultados.map((item) => {
            const yaEsta = excluir.includes(item.id_item);
            return (
              <li key={item.id_item} className="vt-resultado">
                <div>
                  <strong>{item.nombre_producto}</strong>
                  <span className="vt-mono">{item.id_item}</span>
                </div>
                <Badge texto={item.nombre_estado} />
                <button type="button" className="vt-btn vt-btn--primary vt-btn--sm" disabled={yaEsta} onClick={() => agregar(item)}>
                  {yaEsta ? 'En la lista' : 'Agregar'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
