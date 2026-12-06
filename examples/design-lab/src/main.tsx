import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { registerServiceWorker } from './foundation/register-service-worker.js';
import { configureToasts } from './foundation/toast.js';
// Foundation CSS (layer foundation), then the design module (layers design.tokens and
// design.components), then the brand inputs and the app's own few classes.
import './foundation/shell.css';
import './foundation/touch.css';
import './foundation/motion.css';
import './foundation/sheet.css';
import './foundation/toast.css';
import './foundation/scroll-edges.css';
import './foundation/design-tokens.css';
import './foundation/design.css';
import './brand.css';
import './app.css';

configureToasts({ undoLabel: 'Rückgängig' });

// Brand and theme from the URL before the first paint (no flash of the wrong look): data-theme and
// color-scheme together, as the profile module's pre-paint script may have written an inline
// color-scheme from the stored choice.
{
  const q = new URLSearchParams(location.search);
  const html = document.documentElement;
  const theme = q.get('theme');
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    html.dataset.theme = theme;
    html.style.colorScheme = theme === 'system' ? '' : theme;
  }
  const brand = q.get('brand');
  html.dataset.brand = brand === 'finance' || brand === 'omni' || brand === 'acme' ? brand : 'paper';
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Production only (see template). The lab is built with a relative base so it runs under any
// path; the worker's scope is the directory the page was served from.
if (import.meta.env.PROD) registerServiceWorker({ base: new URL('.', location.href).pathname, name: 'design-lab' });
