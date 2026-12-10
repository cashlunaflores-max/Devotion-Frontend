import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

// Notificaciones flotantes arriba a la derecha.
// Uso:  const toast = useToast();  toast.ok('Guardado');  toast.error('Algo falló');
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const contador = useRef(0);

  const quitar = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const mostrar = useCallback((tipo, texto) => {
    contador.current += 1;
    const id = contador.current;
    setToasts((t) => [...t, { id, tipo, texto }]);
    setTimeout(() => quitar(id), tipo === 'error' ? 7000 : 4500);
  }, [quitar]);

  const api = useMemo(() => ({
    ok: (t) => mostrar('ok', t),
    error: (t) => mostrar('error', t),
    aviso: (t) => mostrar('aviso', t),
  }), [mostrar]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="ed-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`ed-toast ed-toast--${t.tipo}`}>
            <span>{t.texto}</span>
            <button type="button" aria-label="Cerrar aviso" onClick={() => quitar(t.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
