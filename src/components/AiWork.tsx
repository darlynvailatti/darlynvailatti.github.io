import { AI_WORK, type AiCase } from '../data/content';
import { useScene } from '../hooks/useScene';
import { Logo, Tag } from './icons';

export function AiWork() {
  return (
    <section id="ai" className="section" aria-labelledby="ai-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">02 / AI in production</span>
          <h2 id="ai-title" className="h2">Agents and LLMs, measured by what they ship</h2>
          <p className="lede">
            A closer look at two of the systems above, where AI does real work inside production pipelines, not demos.
          </p>
        </div>
        <div className="cases">
          {AI_WORK.map((c) => (
            <Case key={c.id} c={c} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Case({ c }: { c: AiCase }) {
  const { canvasRef, labelsRef, handle } = useScene<HTMLOListElement>(c.scene, 'scroll');

  return (
    <article
      id={`ai-${c.id}`}
      className="case"
      aria-labelledby={`case-${c.id}`}
      onMouseEnter={() => handle.current?.play()}
      onMouseLeave={() => handle.current?.setMode('scroll')}
    >
      <div className="case__meta">
        <span className="case__company">
          <Logo name={c.company} size={28} />
          {c.company}
        </span>
        <span>{c.years}</span>
      </div>
      <h3 id={`case-${c.id}`} className="case__title">{c.title}</h3>
      <figure className="diagram">
        <canvas ref={canvasRef} aria-hidden="true" />
        <ol className="diagram__labels" aria-label="Pipeline" ref={labelsRef}>
          {c.flow.map((step, i) => (
            <li key={step} className={i === c.flow.length - 1 ? 'diagram__label diagram__label--out' : 'diagram__label'}>
              {step}
            </li>
          ))}
          {c.driver && <li className="diagram__label diagram__label--driver">{c.driver}</li>}
        </ol>
      </figure>
      <p className="case__summary">{c.summary}</p>
      <div className="case__outcome">
        <span className="case__value">{c.outcome.value}</span>
        <span className="case__label">{c.outcome.label}</span>
      </div>
      <div className="tags">
        {c.tags.map((t) => (
          <Tag key={t} name={t} />
        ))}
      </div>
    </article>
  );
}
