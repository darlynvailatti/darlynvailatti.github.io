import { JOURNEY } from '../data/content';
import { LuMapPin } from 'react-icons/lu';

export function Journey() {
  return (
    <section id="journey" className="section" aria-labelledby="journey-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">06 / Journey</span>
          <h2 id="journey-title" className="h2">Brazil → the US → Australia</h2>
        </div>
        <ol className="stops">
          {JOURNEY.map((s) => (
            <li className="stop" key={s.place}>
              <div className="stop__line" aria-hidden="true">
                <span className="stop__dot" />
                <span className="stop__dash" />
              </div>
              <span className="stop__years">{s.years}</span>
              <span className="stop__place">
                <LuMapPin className="ic" aria-hidden="true" focusable="false" />
                {s.place}
              </span>
              <span className="stop__what">{s.what}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
