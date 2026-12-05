import ReactGA from 'react-ga4';

const TRACKING_ID = 'G-94GH8D0WXS';
// Only report from production builds; VITE_NO_ANALYTICS=1 turns it off (e.g. for preview builds).
const enabled = import.meta.env.PROD && !import.meta.env.VITE_NO_ANALYTICS;

if (enabled) ReactGA.initialize(TRACKING_ID);

export function trackPageView(page: string, title: string) {
  if (enabled) ReactGA.send({ hitType: 'pageview', page, title });
}

export function trackEvent(category: string, action: string, label: string) {
  if (enabled) ReactGA.event({ category, action, label, nonInteraction: false, transport: 'xhr' });
}
