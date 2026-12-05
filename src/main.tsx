import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ACCENT } from './theme';
import './styles/global.css';

document.documentElement.style.setProperty('--accent', ACCENT);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
