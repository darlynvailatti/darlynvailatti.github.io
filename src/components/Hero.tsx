import type { PointerEvent } from 'react';
import { JOBS, PROFILE } from '../data/content';
import { useScene } from '../hooks/useScene';
import { RESUME_URL, SELFIE_URL } from '../lib/links';
import { trackEvent } from '../analytics';
import { LuArrowDown, LuArrowUpRight, LuDownload, LuMapPin } from 'react-icons/lu';
import { GithubIcon, LinkedinIcon } from './icons';

/** The current role leads the hero (recruiters look for it first), followed by the previous company. */
const CURRENT = JOBS.find((j) => !j.end) ?? JOBS[0];
const PREVIOUS = JOBS[JOBS.indexOf(CURRENT) + 1];

export function Hero() {
  const { canvasRef, handle } = useScene('hero', 'static');

  // The pointer, relative to the network's canvas (-1..1, y down). It tilts the network from anywhere in
  // the hero, and interacts with it (links, glow, lean) when over or near the canvas.
  const toCanvas = (e: PointerEvent<HTMLElement>) => {
    const c = canvasRef.current;
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
    return { x, y, inside: Math.abs(x) <= 1.1 && Math.abs(y) <= 1.1 };
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const p = toCanvas(e);
    if (p) handle.current?.setPointer(p.x, p.y, p.inside);
  };
  const onPointerLeave = () => handle.current?.setPointer(0, 0, false);
  // A click or tap on the network sends a pulse through it (links and buttons keep their own clicks).
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    const p = toCanvas(e);
    if (p?.inside && !(e.target as HTMLElement).closest('a, button')) handle.current?.pulse(p.x, p.y);
  };

  return (
    <section id="top" className="hero" onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerDown={onPointerDown}
      aria-labelledby="hero-title">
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
                {CURRENT.role} at <strong>{CURRENT.company}</strong>
                {PREVIOUS && <> · previously {PREVIOUS.company}</>}
              </span>
              <span className="status">
                <span className="status__dot" aria-hidden="true" />
                <LuMapPin className="ic" aria-hidden="true" focusable="false" />
                {PROFILE.location} · {PROFILE.status}
              </span>
            </div>
          </div>

          <h1 id="hero-title" className="hero__title">
            I build integration platforms, and the <em>AI agents</em> that ship them.
          </h1>
          <p className="hero__intro">{PROFILE.intro}</p>

          <div className="hero__ctas">
            <a className="btn btn--primary" href="#work">
              See the work <LuArrowDown className="ic" aria-hidden="true" focusable="false" />
            </a>
            <a
              className="btn"
              href={RESUME_URL}
              download="Darlyn-Vailatti-Resume.pdf"
              onClick={() => trackEvent('hero', 'download', 'resume')}
            >
              <LuDownload className="ic" aria-hidden="true" focusable="false" />
              Download resume
            </a>
            <div className="hero__social">
              <a className="link-muted" href={PROFILE.github} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('hero', 'click', 'github')}>
                <GithubIcon className="ic" aria-hidden="true" focusable="false" />
                GitHub
                <LuArrowUpRight className="ic ic--sm" aria-hidden="true" focusable="false" />
              </a>
              <a className="link-muted" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('hero', 'click', 'linkedin')}>
                <LinkedinIcon className="ic" aria-hidden="true" focusable="false" />
                LinkedIn
                <LuArrowUpRight className="ic ic--sm" aria-hidden="true" focusable="false" />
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
