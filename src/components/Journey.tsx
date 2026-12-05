import { EDUCATION, JOURNEY } from '../data/content';

export function Journey() {
  return (
    <section id="journey" className="section" aria-labelledby="journey-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">03 / Journey</span>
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
              <span className="stop__place">{s.place}</span>
              <span className="stop__what">{s.what}</span>
            </li>
          ))}
        </ol>
        <h3 className="sr-only">Education</h3>
        <div className="edu">
          {EDUCATION.map((e) => (
            <div className="edu__item" key={e.title}>
              <span className="edu__meta">
                {e.years} · {e.school}
              </span>
              <span className="edu__title">{e.title}</span>
              <span className="edu__focus">{e.focus}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
