import { PROFILE } from '../data/content';
import { RESUME_URL } from '../lib/links';
import { trackEvent } from '../analytics';

interface NavProps {
  onOpenPalette: () => void;
  shortcut: string;
}

export function Nav({ onOpenPalette, shortcut }: NavProps) {
  return (
    <header className="nav">
      <div className="container nav__inner">
        <a href="#top" className="nav__brand" aria-label={`${PROFILE.name}, back to top`}>
          <span className="nav__mark" aria-hidden="true">dv</span>
          <span>{PROFILE.handle}</span>
        </a>
        <nav className="nav__links hide-sm" aria-label="Sections">
          <a href="#work">Experience</a>
          <a href="#ai">AI work</a>
          <a href="#education">Education</a>
          <a href="#toolkit">Toolkit</a>
          <a href="#projects">Projects</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="nav__actions">
          <button type="button" className="kbd-btn" onClick={onOpenPalette} aria-label="Open command palette" aria-keyshortcuts="Meta+K Control+K">
            <SearchIcon />
            <span className="hide-sm">Jump to…</span>
            <kbd>{shortcut}</kbd>
          </button>
          <a
            className="btn btn--primary btn--sm"
            href={RESUME_URL}
            download="Darlyn-Vailatti-Resume.pdf"
            onClick={() => trackEvent('nav', 'download', 'resume')}
          >
            Resume
          </a>
        </div>
      </div>
    </header>
  );
}

export function SearchIcon({ size = 14 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}
