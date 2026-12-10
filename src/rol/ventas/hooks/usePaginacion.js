import { useEffect, useMemo, useState } from 'react';

// Paginación en el cliente. Por defecto 15 por página (igual que RRHH).
// `reiniciarCon`: valor (string/number) que, al cambiar, devuelve a la página 1 (p. ej. los filtros).
export default function usePaginacion(lista, { inicial = 15, reiniciarCon = '' } = {}) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(inicial);

  const total = lista.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));

  useEffect(() => {
    setPagina(1);
  }, [reiniciarCon]);

  useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const visibles = useMemo(
    () => lista.slice((pagina - 1) * porPagina, pagina * porPagina),
    [lista, pagina, porPagina],
  );

  const cambiarPorPagina = (n) => {
    setPorPagina(n);
    setPagina(1);
  };

  return { pagina, setPagina, porPagina, cambiarPorPagina, total, totalPaginas, visibles };
}
