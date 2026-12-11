import { useEffect, useRef, useState } from 'react';
import { ApiError, esAbort, mensajeDeError } from '../../../utils/api';
import { listarItems, obtenerItem } from '../services/ventasService';
import Badge from './Badge';
import { useToast } from './ToastProvider';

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
    // El contenedor principal debe ser relative para que la lista absoluta se posicione respecto a él
    <div className="vt-buscaritem" style={{ position: 'relative', width: '100%', marginBottom: '20px' }}>
      
      {/* CAJA DE BÚSQUEDA */}
      <div 
        className="vt-search" 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          border: '1px solid #d1d5db', 
          borderRadius: '8px', 
          padding: '0 12px', 
          backgroundColor: '#fff', 
          maxWidth: '450px', 
          height: '42px',
          boxSizing: 'border-box'
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px', color: '#6b7280', flexShrink: 0 }}>
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        
        <input
          ref={inputRef}
          className="vt-input"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alPresionarEnter}
          placeholder={placeholder ?? 'Escanea el IMEI o busca por nombre del producto…'}
          aria-label="Buscar ítem"
          style={{
            flex: 1,
            width: '100%',
            height: '100%',
            border: 'none', 
            background: 'transparent', 
            outline: 'none', 
            padding: '0 8px',
            fontSize: '14px'
          }}
        />
      </div>

      {/* MENSAJES DE ESTADO */}
      <div style={{ position: 'absolute', top: '45px', left: 0, width: '100%', maxWidth: '450px' }}>
        {buscando && <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0' }}>Buscando…</p>}
        {error && <p style={{ fontSize: '12px', color: '#ef4444', margin: '4px 0' }}>{error}</p>}
        {!buscando && !error && texto.trim().length >= 2 && resultados.length === 0 && (
          <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0' }}>No hay ítems {estado.toLowerCase()}s que coincidan en tu sede.</p>
        )}
      </div>

      {/* LISTA DE RESULTADOS FLOTANTE */}
      {resultados.length > 0 && (
        <ul 
          className="vt-resultados" 
          style={{ 
            position: 'absolute', 
            top: '45px', 
            left: 0, 
            width: '100%', 
            maxWidth: '450px', 
            backgroundColor: '#fff', 
            border: '1px solid #e5e7eb', 
            borderRadius: '8px', 
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            zIndex: 50, 
            maxHeight: '300px', 
            overflowY: 'auto',
            padding: 0, 
            listStyle: 'none', 
            margin: 0
          }}
        >
          {resultados.map((item) => {
            const yaEsta = excluir.includes(item.id_item);
            return (
              <li 
                key={item.id_item} 
                className="vt-resultado" 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #f3f4f6' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <strong style={{ fontSize: '14px', color: '#111827' }}>{item.nombre_producto}</strong>
                  <span className="vt-mono" style={{ fontSize: '12px', color: '#6b7280' }}>{item.id_item}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Badge texto={item.nombre_estado} />
                  <button 
                    type="button" 
                    className="vt-btn vt-btn--primary vt-btn--sm" 
                    disabled={yaEsta} 
                    onClick={() => agregar(item)}
                    style={{ padding: '6px 12px', borderRadius: '6px', cursor: yaEsta ? 'not-allowed' : 'pointer', opacity: yaEsta ? 0.6 : 1 }}
                  >
                    {yaEsta ? 'En la lista' : 'Agregar'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}