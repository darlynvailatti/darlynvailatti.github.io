import { useRef } from 'react';
import { METRICS } from '../data/content';
import { useScene } from '../hooks/useScene';
import { METRIC_ICONS } from './icons';

/** A sparkline's points ("x,y x,y …", y down in a 64×18 box) as values, higher is more. */
const sparkValues = (spark: string) => spark.split(' ').map((pt) => 18 - Number(pt.split(',')[1]));
const DATA = METRICS.map((m) => sparkValues(m.spark));

/** The value counted up to fraction k: "7M+" at 0.5 reads "4M+". Exact once (nearly) there. */
function countTo(value: string, k: number) {
  const m = /^(\D*)(\d+)(.*)$/.exec(value);
  if (!m || k >= 0.985) return value;
  return `${m[1]}${Math.round(Number(m[2]) * k)}${m[3]}`;
}

export function Metrics() {
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const values = useRef<(HTMLSpanElement | null)[]>([]);
  // The numbers count up once, with the first build of the charts, and then stay put.
  const counted = useRef(-1);

  const { canvasRef } = useScene('metrics', 'scroll', {
    slots: () => slots.current.filter((el): el is HTMLSpanElement => !!el),
    data: DATA,
    onFrame: (p) => {
      const k = Math.min(1, p / 0.85);
      if (counted.current >= 1 || k <= counted.current) return;
      counted.current = k;
      values.current.forEach((el, i) => {
        if (el) el.textContent = countTo(METRICS[i].value, k);
      });
    },
  });

  return (
    <section className="section" aria-label="Impact">
      <div className="container metrics-wrap">
        <canvas ref={canvasRef} className="metrics__canvas" aria-hidden="true" />
        <dl className="metrics">
          {METRICS.map((m, i) => {
            const Icon = METRIC_ICONS[m.label];
            return (
              <div className="metric" key={m.label}>
                <dt className="metric__label">
                  <span className="metric__label-text">
                    {Icon && <Icon className="ic metric__icon" aria-hidden="true" focusable="false" />}
                    {m.label}
                  </span>
                  {/* The isometric chart is drawn here; the flat sparkline is the fallback without WebGL. */}
                  <span className="metric__chart" ref={(el) => void (slots.current[i] = el)} aria-hidden="true">
                    <svg width="64" height="18" viewBox="0 0 64 18" fill="none" stroke="var(--accent)" strokeWidth="1.5">
                      <polyline points={m.spark} />
                    </svg>
                  </span>
                </dt>
                <dd className="metric__value">
                  <span aria-hidden="true" ref={(el) => void (values.current[i] = el)}>
                    {m.value}
                  </span>
                  <span className="sr-only">{m.value}</span>
                </dd>
                <dd className="metric__unit">{m.unit}</dd>
                <dd className="metric__source">{m.source}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
