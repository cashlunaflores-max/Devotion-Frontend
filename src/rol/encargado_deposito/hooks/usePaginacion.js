import { useEffect, useMemo, useState } from 'react';

// Paginación en el navegador para listas que ya vinieron completas. Por defecto 15 por página.
export default function usePaginacion(lista = [], inicial = 15) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(inicial);
  const total = lista.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));

  useEffect(() => { if (pagina > paginas) setPagina(paginas); }, [pagina, paginas]);

  const visibles = useMemo(
    () => lista.slice((pagina - 1) * porPagina, pagina * porPagina),
    [lista, pagina, porPagina]
  );

  const cambiarPorPagina = (n) => { setPorPagina(Number(n)); setPagina(1); };
  return { pagina, setPagina, porPagina, cambiarPorPagina, total, paginas, visibles };
}
