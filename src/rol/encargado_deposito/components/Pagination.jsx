const OPCIONES = [15, 25, 50, 100];

function ventana(pagina, paginas) {
  const ini = Math.max(1, Math.min(pagina - 2, paginas - 4));
  const fin = Math.min(paginas, ini + 4);
  const out = [];
  for (let i = ini; i <= fin; i += 1) out.push(i);
  return out;
}

// Dos modos:
//  - Con "total" (lista completa en el navegador): muestra números de página.
//  - Sin "total" (paginación del servidor): usa "hayMas" y "cantidadActual".
export default function Pagination({
  pagina, porPagina, onPagina, onPorPagina,
  total, paginas, hayMas, cantidadActual = 0, etiqueta = 'registros',
}) {
  const conTotal = typeof total === 'number';
  const cantidad = conTotal ? Math.min(porPagina, Math.max(0, total - (pagina - 1) * porPagina)) : cantidadActual;
  if (conTotal ? total === 0 : cantidad === 0 && pagina === 1) return null;

  const desde = (pagina - 1) * porPagina + 1;
  const hasta = desde + cantidad - 1;
  const hayPrevia = pagina > 1;
  const haySiguiente = conTotal ? pagina < paginas : Boolean(hayMas);

  return (
    <div className="ed-pager">
      <span className="ed-pager__texto">
        Mostrando {desde} al {hasta}{conTotal ? ` de ${total}` : ''} {etiqueta}
      </span>
      <label className="ed-pager__select">
        Por página
        <select className="ed-select ed-select--chico" value={porPagina} onChange={(e) => onPorPagina(Number(e.target.value))}>
          {OPCIONES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <div className="ed-pager__botones">
        <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" disabled={!hayPrevia} onClick={() => onPagina(pagina - 1)}>‹ Anterior</button>
        {conTotal && ventana(pagina, paginas).map((n) => (
          <button key={n} type="button" className={`ed-btn ed-btn--chico ${n === pagina ? 'ed-btn--primario' : 'ed-btn--fantasma'}`} onClick={() => onPagina(n)}>{n}</button>
        ))}
        <button type="button" className="ed-btn ed-btn--chico ed-btn--secundario" disabled={!haySiguiente} onClick={() => onPagina(pagina + 1)}>Siguiente ›</button>
      </div>
    </div>
  );
}
