import { PROJECTS } from '../data/content';
import { trackEvent } from '../analytics';
import { GithubIcon, Tag } from './icons';
import { LuArrowUpRight, LuPlay } from 'react-icons/lu';

export function Projects() {
  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">05 / Projects</span>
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
                    <Tag key={t} name={t} />
                  ))}
                </div>
                <span className="card__cta">
                  {p.url.includes('github.com') ? (
                    <GithubIcon className="ic" aria-hidden="true" focusable="false" />
                  ) : (
                    <LuPlay className="ic" aria-hidden="true" focusable="false" />
                  )}
                  {p.cta}
                  <LuArrowUpRight className="ic" aria-hidden="true" focusable="false" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
