export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mg-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={`mg-tab ${value === t.id ? 'active' : ''}`} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="mg-tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
