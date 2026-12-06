import { useEffect, useRef, useState } from 'react';
import { AI_WORK, CAREER_YEARS, JOBS, type Job } from '../data/content';
import { useScene } from '../hooks/useScene';
import { formatMonth, formatSpan, nowYears, toYears } from '../lib/time';
import { LuArrowDown, LuCalendar, LuMapPin } from 'react-icons/lu';
import { Logo, Tag } from './icons';

/**
 * Experience scenes: isometric, framed to fit inside the right-hand column at 90% of it, so the box
 * never clips them, zooming in about 8% as the panel crosses the middle of the screen.
 */
const SCENE_VIEW = { iso: true, zoom: { base: 0.9, swing: 0.08 } };

/** On phones the scenes would render too small to read, so they are hidden (see global.css) and not mounted. */
const PHONE = '(max-width: 720px)';

function useIsPhone() {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PHONE).matches);
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const on = () => setPhone(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

export function Experience() {
  const now = nowYears();

  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="container">
        <div className="work-head">
          <div className="section-head" style={{ marginBottom: 0 }}>
            <span className="eyebrow">01 / Experience</span>
            <h2 id="work-title" className="h2">
              A trace through {CAREER_YEARS} years of systems
            </h2>
          </div>
        </div>
        <ol className="panels">
          {JOBS.map((job, i) => (
            <ExperiencePanel key={job.id} job={job} index={i + 1} now={now} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function ExperiencePanel({ job, index, now }: { job: Job; index: number; now: number }) {
  // Jobs with an AI case study link down to it, so the deep dive is one click away.
  const caseStudy = AI_WORK.find((c) => c.company === job.company);
  const phone = useIsPhone();
  const { canvasRef, labelsRef, handle } = useScene<HTMLUListElement>(job.scene, 'scroll', { ...SCENE_VIEW, enabled: !phone });
  const panelRef = useRef<HTMLLIElement>(null);
  const [inView, setInView] = useState(false);
  const [engaged, setEngaged] = useState(false);

  // A panel is "active" while it crosses the middle band of the viewport.
  useEffect(() => {
    const el = panelRef.current;
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: '-38% 0px -38% 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Hover or keyboard focus holds the scene fully built; leaving resumes its loop.
  const engage = () => {
    setEngaged(true);
    handle.current?.play();
  };
  const release = () => {
    setEngaged(false);
    handle.current?.setMode('scroll');
  };

  const start = toYears(job.start);
  const end = job.end ? toYears(job.end) : now;
  const active = inView || engaged;
  const n = String(index).padStart(2, '0');

  return (
    <li
      ref={panelRef}
      className={`panel${active ? ' is-active' : ''}`}
      onMouseEnter={engage}
      onMouseLeave={release}
      onFocus={engage}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) release();
      }}
    >
      <div className="panel__span">
        <span className="panel__span-label">SPAN {n}</span>
        <span className="panel__duration">{formatSpan(start, end)}</span>
        <span className="panel__dates">
          <LuCalendar className="ic" aria-hidden="true" focusable="false" />
          {formatMonth(job.start)} — {formatMonth(job.end)}
        </span>
      </div>

      <div className="panel__body">
        <div className="panel__title">
          <Logo name={job.company} size={36} />
          <h3 className="panel__company">
            <a href={job.website} target="_blank" rel="noopener noreferrer">
              {job.company}
            </a>
          </h3>
          <span className="panel__role">{job.role}</span>
        </div>
        <span className="panel__location">
          <LuMapPin className="ic" aria-hidden="true" focusable="false" />
          {job.location}
        </span>
        {job.impact && (
          <p className="panel__impact">
            <strong>{job.impact.value}</strong> {job.impact.label}
          </p>
        )}
        <ul className="bullets">
          {job.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        {caseStudy && (
          <a className="panel__case" href={`#ai-${caseStudy.id}`}>
            Case study: {caseStudy.title}
            <LuArrowDown className="ic" aria-hidden="true" focusable="false" />
          </a>
        )}
        <ul className="tags" aria-label="Technologies" style={{ margin: '6px 0 0', padding: 0, listStyle: 'none' }}>
          {job.tags.map((t) => (
            <Tag key={t} name={t} as="li" />
          ))}
        </ul>
      </div>

      {/* The scene lives in the right-hand column, so it never sits behind the text. */}
      <div className="panel__aside" data-scene-frame aria-hidden="true">
        <div className="scene">
          <canvas ref={canvasRef} />
          {/* Captions pinned to the scene's parts; decorative, since the bullets say the same. */}
          <ul className="scene__labels" ref={labelsRef}>
            {job.captions.map((c) => (
              <li key={c} className="scene__label">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}
