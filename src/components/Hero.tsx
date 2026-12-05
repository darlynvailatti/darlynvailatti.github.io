import type { PointerEvent } from 'react';
import { PROFILE } from '../data/content';
import { useScene } from '../hooks/useScene';
import { RESUME_URL, SELFIE_URL } from '../lib/links';
import { trackEvent } from '../analytics';

export function Hero() {
  const { canvasRef, handle } = useScene('hero', 'static');

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    handle.current?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };

  return (
    <section id="top" className="hero" onPointerMove={onPointerMove} aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__copy">
          <div className="identity">
            <div className="avatar">
              <img src={SELFIE_URL} alt={`Portrait of ${PROFILE.name}`} width={96} height={96} />
              <span className="avatar__dot" aria-hidden="true" />
            </div>
            <div className="identity__text">
              <span className="identity__name">{PROFILE.name}</span>
              <span className="identity__meta">
                {PROFILE.title} · {PROFILE.focus}
              </span>
              <span className="status">
                <span className="status__dot" aria-hidden="true" />
                {PROFILE.location} · {PROFILE.status}
              </span>
            </div>
          </div>

          <h1 id="hero-title" className="hero__title">
            I build integration platforms, and the <em>AI agents</em> that ship them.
          </h1>
          <p className="hero__intro">{PROFILE.intro}</p>

          <div className="hero__ctas">
            <a className="btn btn--primary" href="#ai">
              See the work <span aria-hidden="true">↓</span>
            </a>
            <a
              className="btn"
              href={RESUME_URL}
              download="Darlyn-Vailatti-Resume.pdf"
              onClick={() => trackEvent('hero', 'download', 'resume')}
            >
              Download resume
            </a>
            <div className="hero__social">
              <a className="link-muted" href={PROFILE.github} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('hero', 'click', 'github')}>
                GitHub ↗
              </a>
              <a className="link-muted" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('hero', 'click', 'linkedin')}>
                LinkedIn ↗
              </a>
            </div>
          </div>
        </div>

        <div className="hero__stage" aria-hidden="true">
          <canvas ref={canvasRef} />
          <span className="chip" style={{ top: '8%', left: '6%' }}>X12 → JSON</span>
          <span className="chip" style={{ top: '18%', right: '4%' }}>AS2 · SFTP</span>
          <span className="chip" style={{ bottom: '24%', left: 0 }}>agent: build → validate ✓</span>
          <span className="chip chip--accent" style={{ bottom: '12%', right: '10%' }}>webhook · 200 OK</span>
        </div>
      </div>
    </section>
  );
}
