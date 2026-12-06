import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AI_WORK, CERTIFICATIONS, EDUCATION, JOBS, PROFILE, PROJECTS, SKILLS } from '../data/content';
import { RESUME_URL } from '../lib/links';
import { loadScenes } from '../hooks/useScene';
import { trackEvent } from '../analytics';
import { SearchIcon } from './Nav';

interface Command {
  id: string;
  group: 'NAVIGATE' | 'ACTIONS' | 'FOR ENGINEERS';
  glyph: string;
  label: string;
  hint?: string;
  keywords?: string;
  run: () => string | void; // optional toast message
}

interface Props {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function resumeJson() {
  const data = {
    name: PROFILE.fullName,
    title: `${PROFILE.title} · ${PROFILE.focus}`,
    location: PROFILE.location,
    email: PROFILE.email,
    links: { github: PROFILE.github, linkedin: PROFILE.linkedin },
    summary: PROFILE.intro,
    experience: JOBS.map(({ company, role, location, website, start, end, impact, bullets, tags }) => ({
      company, role, location, website, start, end: end ?? 'present',
      impact: impact ? `${impact.value} ${impact.label}` : undefined, highlights: bullets, stack: tags,
    })),
    aiInProduction: AI_WORK.map(({ company, title, summary, flow, outcome }) => ({
      company, title, summary, pipeline: flow.join(' → '), outcome: `${outcome.value} ${outcome.label}`,
    })),
    education: EDUCATION,
    certificationsAndTalks: CERTIFICATIONS,
    skills: Object.fromEntries(SKILLS.map((s) => [s.group, s.items])),
    projects: PROJECTS.map(({ title, years, description, tags, url }) => ({ title, years, description, stack: tags, url })),
  };
  return JSON.stringify(data, null, 2);
}

const COMMANDS: Command[] = [
  { id: 'work', group: 'NAVIGATE', glyph: '01', label: 'Experience', keywords: 'work jobs career', run: () => scrollToId('work') },
  { id: 'ai', group: 'NAVIGATE', glyph: '02', label: 'AI in production', keywords: 'llm agents agentic', run: () => scrollToId('ai') },
  { id: 'education', group: 'NAVIGATE', glyph: '03', label: 'Education and certifications', keywords: 'degree masters bachelor university certificates talks', run: () => scrollToId('education') },
  { id: 'toolkit', group: 'NAVIGATE', glyph: '04', label: 'Toolkit', keywords: 'skills stack tech', run: () => scrollToId('toolkit') },
  { id: 'projects', group: 'NAVIGATE', glyph: '05', label: 'Projects', keywords: 'side ml hardware', run: () => scrollToId('projects') },
  { id: 'journey', group: 'NAVIGATE', glyph: '06', label: 'Journey', keywords: 'brazil us australia moves', run: () => scrollToId('journey') },
  { id: 'contact', group: 'NAVIGATE', glyph: '07', label: 'Contact', keywords: 'hire email', run: () => scrollToId('contact') },
  { id: 'top', group: 'NAVIGATE', glyph: '↑', label: 'Back to top', keywords: 'home', run: () => scrollToId('top') },
  {
    id: 'copy-email', group: 'ACTIONS', glyph: '@', label: 'Copy email address', hint: PROFILE.email, keywords: 'contact mail',
    run: () => {
      navigator.clipboard?.writeText(PROFILE.email).catch(() => undefined);
      return 'Email copied to clipboard';
    },
  },
  {
    id: 'resume', group: 'ACTIONS', glyph: '↓', label: 'Download resume (PDF)', keywords: 'cv',
    run: () => {
      const a = document.createElement('a');
      a.href = RESUME_URL;
      a.download = 'Darlyn-Vailatti-Resume.pdf';
      a.click();
      return 'Resume downloading';
    },
  },
  { id: 'mail', group: 'ACTIONS', glyph: '✉', label: 'Send an email', keywords: 'contact', run: () => void (window.location.href = `mailto:${PROFILE.email}`) },
  { id: 'github', group: 'ACTIONS', glyph: '↗', label: 'Open GitHub', keywords: 'code repos', run: () => openUrl(PROFILE.github) },
  { id: 'linkedin', group: 'ACTIONS', glyph: '↗', label: 'Open LinkedIn', keywords: 'profile', run: () => openUrl(PROFILE.linkedin) },
  {
    id: 'json', group: 'FOR ENGINEERS', glyph: '{}', label: 'View resume as JSON', hint: 'resume.json', keywords: 'api data',
    run: () => {
      const url = URL.createObjectURL(new Blob([resumeJson()], { type: 'application/json' }));
      openUrl(url);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  },
  {
    id: 'replay', group: 'FOR ENGINEERS', glyph: '▶', label: 'Replay every scene', keywords: 'animation three webgl',
    run: () => {
      void loadScenes().then((m) => m.replayAllScenes());
      return 'Replaying all scenes';
    },
  },
];

export function CommandPalette({ open, onClose, onToast }: Props) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) => `${c.label} ${c.group} ${c.keywords ?? ''}`.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      returnFocus.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const run = (cmd: Command) => {
    trackEvent('palette', 'run', cmd.id);
    onClose();
    // Let the dialog unmount (and restore scrolling) before navigating.
    requestAnimationFrame(() => {
      const msg = cmd.run();
      if (msg) onToast(msg);
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      run(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus inside the dialog
    }
  };

  let lastGroup = '';
  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKeyDown}>
        <div className="palette__search">
          <SearchIcon size={18} />
          <input
            ref={inputRef}
            className="palette__input"
            type="text"
            placeholder="Type a command or search…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>
        <div className="palette__list" id="palette-list" role="listbox" ref={listRef}>
          {results.length === 0 && <div className="palette__empty">No commands match “{query}”</div>}
          {results.map((cmd, i) => {
            const header = cmd.group !== lastGroup ? cmd.group : null;
            lastGroup = cmd.group;
            return (
              <div key={cmd.id} role="presentation">
                {header && (
                  <div className="palette__group" role="presentation">
                    {header}
                  </div>
                )}
                <div
                  id={`cmd-${cmd.id}`}
                  role="option"
                  aria-selected={i === active}
                  className="palette__item"
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(cmd)}
                >
                  <span className="palette__glyph" aria-hidden="true">{cmd.glyph}</span>
                  <span className="palette__label">{cmd.label}</span>
                  {cmd.hint && <span className="palette__hint">{cmd.hint}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="palette__foot" aria-hidden="true">
          <span>↑ ↓ navigate · ↵ run · esc close</span>
          <span>{PROFILE.handle}</span>
        </div>
      </div>
    </div>
  );
}
