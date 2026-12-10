import { useEffect, useState, useCallback } from 'react';
import { esAbort, mensajeDeError } from '../../../utils/api';

/*
  Carga datos al montar y cada vez que cambian `deps`.
  - Cancela la petición anterior si cambian las dependencias o se desmonta el componente.
  - Devuelve { datos, cargando, error, recargar }.

  const { datos, cargando, error, recargar } = useCargar(
    (signal) => listarVentas({ id_sede }, signal),
    [id_sede],
  );
*/
export default function useCargar(funcion, deps = [], inicial = null) {
  const [estado, setEstado] = useState({ datos: inicial, cargando: true, error: '' });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    let vivo = true;
    setEstado((e) => ({ ...e, cargando: true, error: '' }));

    Promise.resolve()
      .then(() => funcion(control.signal))
      .then((datos) => {
        if (vivo) setEstado({ datos, cargando: false, error: '' });
      })
      .catch((err) => {
        if (!vivo || esAbort(err)) return;
        setEstado((e) => ({ ...e, cargando: false, error: mensajeDeError(err) }));
      });

    return () => {
      vivo = false;
      control.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const recargar = useCallback(() => setTick((t) => t + 1), []);
  return { ...estado, recargar };
}
