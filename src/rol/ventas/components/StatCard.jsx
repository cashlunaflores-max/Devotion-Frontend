export default function StatCard({ icono, etiqueta, valor, nota, tono = 'azul', onClick }) {
  const Etiqueta = onClick ? 'button' : 'div';
  return (
    <Etiqueta type={onClick ? 'button' : undefined} className={`vt-stat vt-stat--${tono} ${onClick ? 'vt-stat--click' : ''}`} onClick={onClick}>
      <span className="vt-stat__icono" aria-hidden="true">
        {icono}
      </span>
      <span className="vt-stat__cuerpo">
        <span className="vt-stat__etiqueta">{etiqueta}</span>
        <strong className="vt-stat__valor">{valor}</strong>
        {nota && <span className="vt-stat__nota">{nota}</span>}
      </span>
    </Etiqueta>
  );
}
