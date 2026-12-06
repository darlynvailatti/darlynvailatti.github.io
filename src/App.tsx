import { useCallback, useEffect, useRef, useState } from 'react';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Metrics } from './components/Metrics';
import { AiWork } from './components/AiWork';
import { Education } from './components/Education';
import { Toolkit } from './components/Toolkit';
import { Experience } from './components/Experience';
import { Projects } from './components/Projects';
import { Journey } from './components/Journey';
import { Contact } from './components/Contact';
import { CommandPalette } from './components/CommandPalette';
import { SHORTCUT_LABEL } from './lib/links';
import { trackPageView } from './analytics';

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>();

  useEffect(() => {
    trackPageView(window.location.pathname, document.title);
  }, []);

  // ⌘K / Ctrl+K toggles the palette from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  return (
    <>
      <a className="skip-link" href="#work">Skip to content</a>
      <Nav onOpenPalette={() => setPaletteOpen(true)} shortcut={SHORTCUT_LABEL} />
      <main>
        <Hero />
        <Metrics />
        <Experience />
        <AiWork />
        <Education />
        <Toolkit />
        <Projects />
        <Journey />
        <Contact shortcut={SHORTCUT_LABEL} />
      </main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onToast={showToast} />
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
