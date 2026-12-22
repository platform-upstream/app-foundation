import React from 'react';
import { createRoot } from 'react-dom/client';
import { App, loadKit } from './App.js';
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
import './foundation/profile.css';
import './foundation/whats-new.css';
import './fonts.css';
import './brand.css';
import './app.css';

configureToasts({ undoLabel: 'Rückgängig' });

// Brand from the URL before the first paint (no flash of the wrong look). The theme is set
// earlier still: profile-theme.js reads ?theme= (data-query-key) and the stored choice.
document.documentElement.dataset.brand = (() => {
  const brand = new URLSearchParams(location.search).get('brand');
  return brand === 'finance' || brand === 'omni' || brand === 'acme' ? brand : 'paper';
})();

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

// A link straight to the kit loads its chunk first (tests read the kit at once)
if (new URLSearchParams(location.search).get('route') === 'kit') await loadKit();
// Inter stands in for the system font on Linux (the test machines): there it is loaded before the
// first paint, as a system font would be. Elsewhere nothing waits.
if (/^Linux x86/.test(navigator.platform)) await document.fonts.load("16px 'Inter Variable'").catch(() => undefined);
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Production only (see template). The lab is built with a relative base so it runs under any
// path; the worker's scope is the directory the page was served from.
if (import.meta.env.PROD) registerServiceWorker({ base: new URL('.', location.href).pathname, name: 'design-lab' });
