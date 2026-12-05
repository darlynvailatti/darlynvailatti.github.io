import { AI_WORK } from '../data/content';

export function AiWork() {
  return (
    <section id="ai" className="section" aria-labelledby="ai-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">01 / AI in production</span>
          <h2 id="ai-title" className="h2">Agents and LLMs, measured by what they ship</h2>
          <p className="lede">
            Two systems where AI does real work inside production pipelines, not demos.
          </p>
        </div>
        <div className="cases">
          {AI_WORK.map((c) => (
            <article className="case" key={c.id} aria-labelledby={`case-${c.id}`}>
              <div className="case__meta">
                <span>{c.company}</span>
                <span>{c.years}</span>
              </div>
              <h3 id={`case-${c.id}`} className="case__title">{c.title}</h3>
              <ol className="flow" aria-label="Pipeline">
                {c.flow.map((step, i) => (
                  <li key={step} className="flow__step" style={{ animationDelay: `${i * 0.9}s` }}>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="case__summary">{c.summary}</p>
              <div className="case__outcome">
                <span className="case__value">{c.outcome.value}</span>
                <span className="case__label">{c.outcome.label}</span>
              </div>
              <div className="tags">
                {c.tags.map((t) => (
                  <span key={t} className="tag">{t}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
