import { METRICS } from '../data/content';

export function Metrics() {
  return (
    <section className="section" aria-label="Impact">
      <dl className="container metrics">
        {METRICS.map((m) => (
          <div className="metric" key={m.label}>
            <dt className="metric__label">
              <span>{m.label}</span>
              <svg aria-hidden="true" width="64" height="18" viewBox="0 0 64 18" fill="none" stroke="var(--accent)" strokeWidth="1.5">
                <polyline points={m.spark} />
              </svg>
            </dt>
            <dd className="metric__value">{m.value}</dd>
            <dd className="metric__unit">{m.unit}</dd>
            <dd className="metric__source">{m.source}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
