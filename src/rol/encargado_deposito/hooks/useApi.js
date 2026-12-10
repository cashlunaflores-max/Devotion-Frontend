import { useCallback, useEffect, useState } from 'react';
import { get, mensajeError } from '../services/api';

// Carga un GET y expone { data, loading, error, recargar }.
// Si path es null/undefined (o enabled=false) no hace nada.
export default function useApi(path, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(path) && enabled);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const clave = `${path || ''}|${JSON.stringify(params || {})}`;

  useEffect(() => {
    if (!path || !enabled) {
      setLoading(false);
      return undefined;
    }
    let vivo = true;
    setLoading(true);
    setError('');
    get(path, params)
      .then((d) => vivo && setData(d))
      .catch((e) => vivo && setError(mensajeError(e)))
      .finally(() => vivo && setLoading(false));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, enabled, tick]);

  const recargar = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, recargar };
}
