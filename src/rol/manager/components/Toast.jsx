import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Icon from './Icons';

const ToastCtx = createContext(null);
let seq = 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((tone, message) => {
    const id = ++seq;
    setItems((cur) => [...cur, { id, tone, message }]);
    setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), tone === 'error' ? 6000 : 4000);
  }, []);

  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    warning: (m) => push('warning', m),
  }), [push]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="mg-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`mg-toast mg-toast-${t.tone}`}>
            <Icon name={t.tone === 'success' ? 'ok' : 'alerta'} size={18} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
