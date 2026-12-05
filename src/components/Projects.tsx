import { PROJECTS } from '../data/content';
import { trackEvent } from '../analytics';

export function Projects() {
  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">02 / Projects</span>
          <h2 id="projects-title" className="h2">Where hardware meets ML</h2>
          <p className="lede">Side projects built end to end — sensors, models and the software around them.</p>
        </div>
        <div className="cards">
          {PROJECTS.map((p) => (
            <a
              key={p.title}
              className="card"
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('projects', 'click', p.title)}
            >
              <img className="card__img" src={p.image} alt={p.alt} loading="lazy" width={1200} height={720} />
              <div className="card__body">
                <div className="card__meta">
                  <span>{p.kind}</span>
                  <span>{p.years}</span>
                </div>
                <h3 className="card__title">{p.title}</h3>
                <p className="card__desc">{p.description}</p>
                <div className="tags card__tags">
                  {p.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
                <span className="card__cta">{p.cta} ↗</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
