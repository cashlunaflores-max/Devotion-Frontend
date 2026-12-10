export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mg-page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="mg-actions">{actions}</div>}
    </div>
  );
}
