import Icon from './Icons';

export default function StatCard({ icon, label, value, hint, tone = 'blue' }) {
  return (
    <article className="mg-stat">
      <span className={`mg-stat-icon mg-tone-${tone}`}><Icon name={icon} size={20} /></span>
      <div>
        <p className="mg-stat-label">{label}</p>
        <p className="mg-stat-value">{value}</p>
        {hint && <p className="mg-stat-hint">{hint}</p>}
      </div>
    </article>
  );
}
