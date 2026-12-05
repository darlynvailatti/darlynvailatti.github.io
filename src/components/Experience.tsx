import { useEffect, useRef, useState } from 'react';
import { JOBS, type Job } from '../data/content';
import { useScene } from '../hooks/useScene';
import { formatMonth, formatSpan, nowYears, toYears } from '../lib/time';

const TIMELINE_START = toYears(JOBS[JOBS.length - 1].start);

export function Experience() {
  const now = nowYears();
  const first = JOBS[JOBS.length - 1].start;

  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="container">
        <div className="work-head">
          <div className="section-head" style={{ marginBottom: 0 }}>
            <span className="eyebrow">02 / Experience</span>
            <h2 id="work-title" className="h2">
              A trace through {Math.floor(now - TIMELINE_START)} years of systems
            </h2>
          </div>
          <p className="trace-meta" style={{ margin: 0 }}>
            trace_id dv-career · {JOBS.length} spans
            <br />
            {first} → now · {formatSpan(TIMELINE_START, now)}
          </p>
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
  const { canvasRef, handle } = useScene(job.scene, 'scroll');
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

  // Hover or keyboard focus plays the scene through to the end.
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
  const total = now - TIMELINE_START;
  const left = ((start - TIMELINE_START) / total) * 100;
  const width = ((end - start) / total) * 100;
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
      <div className="scene" aria-hidden="true">
        <canvas ref={canvasRef} />
      </div>

      <div className="panel__span">
        <span className="panel__span-label">
          SPAN {n} · {formatSpan(start, end)}
        </span>
        <span className="panel__dates">
          {formatMonth(job.start)} — {formatMonth(job.end)}
        </span>
        <div className="track" role="img" aria-label={`${formatMonth(job.start)} to ${formatMonth(job.end)} on a timeline from ${Math.floor(TIMELINE_START)} to today`}>
          <div className="track__bar" style={{ left: `${left}%`, width: `${width}%` }} />
        </div>
        <div className="track__axis" aria-hidden="true">
          <span>{Math.floor(TIMELINE_START)}</span>
          <span>{Math.floor(now)}</span>
        </div>
      </div>

      <div className="panel__body">
        <div className="panel__title">
          <h3 className="panel__company">
            <a href={job.website} target="_blank" rel="noopener noreferrer">
              {job.company}
            </a>
          </h3>
          <span className="panel__role">{job.role}</span>
        </div>
        <span className="panel__location">{job.location}</span>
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
        <ul className="tags" aria-label="Technologies" style={{ margin: '6px 0 0', padding: 0, listStyle: 'none' }}>
          {job.tags.map((t) => (
            <li key={t} className="tag">
              {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="panel__aside">
        <span className="panel__caption">
          fig.{n} — {job.figure}
        </span>
      </div>
    </li>
  );
}
