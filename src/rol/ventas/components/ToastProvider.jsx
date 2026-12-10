import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

const DURACION = { exito: 4000, info: 4000, error: 7000, aviso: 10000 };
const ICONO = { exito: '✅', error: '⛔', aviso: '⚠️', info: 'ℹ️' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const contador = useRef(0);

  const quitar = useCallback((id) => setToasts((lista) => lista.filter((t) => t.id !== id)), []);

  const agregar = useCallback(
    (tipo, mensaje) => {
      const id = ++contador.current;
      setToasts((lista) => [...lista, { id, tipo, mensaje }]);
      setTimeout(() => quitar(id), DURACION[tipo]);
    },
    [quitar],
  );

  const api = useMemo(
    () => ({
      exito: (m) => agregar('exito', m),
      error: (m) => agregar('error', m),
      aviso: (m) => agregar('aviso', m),
      info: (m) => agregar('info', m),
    }),
    [agregar],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="vt-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`vt-toast vt-toast--${t.tipo}`} role={t.tipo === 'error' ? 'alert' : 'status'}>
            <span aria-hidden="true">{ICONO[t.tipo]}</span>
            <p>{t.mensaje}</p>
            <button type="button" className="vt-toast__cerrar" onClick={() => quitar(t.id)} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  return ctx;
}
