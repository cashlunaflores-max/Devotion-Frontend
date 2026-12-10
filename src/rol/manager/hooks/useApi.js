import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from '../services/managerApi';

// GET con estados de carga/error. Se vuelve a pedir si cambian path o params.
export default function useApi(path, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  const ticket = useRef(0);
  const key = JSON.stringify([path, params]);

  const load = useCallback(async () => {
    if (!enabled || !path) return;
    const id = ++ticket.current;
    setLoading(true);
    setError('');
    try {
      const res = await get(path, params);
      if (id === ticket.current) setData(res);
    } catch (e) {
      if (id === ticket.current) { setError(e.message); setData(null); }
    } finally {
      if (id === ticket.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  useEffect(() => {
    load();
    return () => { ticket.current += 1; };
  }, [load]);

  return { data, loading, error, reload: load };
}
