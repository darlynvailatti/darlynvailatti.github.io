import { CERTIFICATIONS, SKILLS } from '../data/content';

export function Toolkit() {
  return (
    <section id="toolkit" className="section" aria-labelledby="toolkit-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">04 / Toolkit</span>
          <h2 id="toolkit-title" className="h2">What I build with</h2>
        </div>
        <div className="toolkit">
          <div className="skills">
            {SKILLS.map((s) => (
              <div className="skills__group" key={s.group}>
                <h3 className="skills__title">{s.group}</h3>
                <ul className="tags" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                  {s.items.map((item) => (
                    <li key={item} className="tag">{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="certs">
            <h3 className="skills__title">Certifications & talks</h3>
            <ul className="certs__list">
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
        </div>
      </div>
    </section>
  );
}
