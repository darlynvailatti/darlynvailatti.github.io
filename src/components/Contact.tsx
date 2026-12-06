import { PROFILE } from '../data/content';
import { RESUME_URL, SELFIE_URL } from '../lib/links';
import { trackEvent } from '../analytics';
import { LuArrowUpRight, LuDownload, LuMail } from 'react-icons/lu';
import { GithubIcon, LinkedinIcon } from './icons';

export function Contact({ shortcut }: { shortcut: string }) {
  return (
    <section id="contact" className="section" style={{ paddingBottom: 64 }} aria-labelledby="contact-title">
      <div className="container">
        <div className="contact">
          <div className="contact__copy">
            <span className="eyebrow">07 / Contact</span>
            <h2 id="contact-title" className="h2 contact__title">
              Have a system that needs to talk to everything?
            </h2>
            <div className="contact__person">
              <img src={SELFIE_URL} alt="" width={56} height={56} loading="lazy" />
              <div>
                <div style={{ fontSize: 14, color: 'var(--muted)' }}>Write to me directly</div>
                <a className="contact__email" href={`mailto:${PROFILE.email}`} onClick={() => trackEvent('contact', 'click', 'email')}>
                  <LuMail className="ic" aria-hidden="true" focusable="false" />
                  {PROFILE.email}
                </a>
              </div>
            </div>
          </div>
          <div className="contact__actions">
            <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('contact', 'click', 'linkedin')}>
              <LinkedinIcon className="ic" aria-hidden="true" focusable="false" />
              LinkedIn
              <LuArrowUpRight className="ic ic--sm" aria-hidden="true" focusable="false" />
            </a>
            <a className="btn" href={PROFILE.github} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('contact', 'click', 'github')}>
              <GithubIcon className="ic" aria-hidden="true" focusable="false" />
              GitHub
              <LuArrowUpRight className="ic ic--sm" aria-hidden="true" focusable="false" />
            </a>
            <a className="btn btn--primary" href={RESUME_URL} download="Darlyn-Vailatti-Resume.pdf" onClick={() => trackEvent('contact', 'download', 'resume')}>
              <LuDownload className="ic" aria-hidden="true" focusable="false" />
              Resume (PDF)
            </a>
          </div>
        </div>
        <footer className="footer">
          <span>
            © {new Date().getFullYear()} {PROFILE.name} · Adelaide, South Australia
          </span>
          <span>Built with React + three.js · press {shortcut} anywhere</span>
        </footer>
      </div>
    </section>
  );
}
