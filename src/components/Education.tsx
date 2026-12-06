import { CERTIFICATIONS, EDUCATION } from '../data/content';
import { AwardIcon, GraduationIcon, Logo } from './icons';

/** Degrees first (the ML master's leads), then certifications and talks: what a screen checks for. */
export function Education() {
  return (
    <section id="education" className="section" aria-labelledby="education-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">03 / Education</span>
          <h2 id="education-title" className="h2">Education & certifications</h2>
          <p className="lede">
            A Master’s in Software Engineering (Machine Learning) in Australia, on top of a bachelor’s and a
            postgraduate degree from Brazil.
          </p>
        </div>
        <h3 className="edu__head">
          <GraduationIcon className="ic" aria-hidden="true" focusable="false" />
          Degrees
        </h3>
        <div className="edu">
          {EDUCATION.map((e, i) => (
            <div className={i === 0 ? 'edu__item edu__item--lead' : 'edu__item'} key={e.title}>
              <div className="edu__school">
                <Logo name={e.school} size={32} />
                <span className="edu__meta">
                  {e.years} · {e.school}
                </span>
              </div>
              <span className="edu__title">{e.title}</span>
              <span className="edu__focus">{e.focus}</span>
            </div>
          ))}
        </div>
        <h3 className="edu__head edu__head--certs">
          <AwardIcon className="ic" aria-hidden="true" focusable="false" />
          Certifications & talks
        </h3>
        <ul className="certs__list certs__list--grid">
          {CERTIFICATIONS.map((c) => (
            <li key={c.title}>
              <span className="certs__name">{c.title}</span>
              <span className="certs__meta">
                {c.issuer} · {c.date}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
