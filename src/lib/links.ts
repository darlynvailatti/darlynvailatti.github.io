import resumeUrl from '../assets/documents/resume.pdf?url';
import selfieUrl from '../assets/images/selfie.jpeg';

export const RESUME_URL = resumeUrl;
export const SELFIE_URL = selfieUrl;

/** "⌘K" on Apple platforms, "Ctrl K" elsewhere. */
export const SHORTCUT_LABEL =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K';
