// The browser entry: load the data of the prerendered page, then hydrate it. The example frame
// (/frame/) is not prerendered: it renders one example on its own.
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { loadPage } from './data';
import { RouterProvider, routeOf } from './router';
import { App } from './App';
import { applyPresets } from '@ds/design-core';
import './styles';

// A stored brand without stored presets (an older visit): its presets now, before hydration
applyPresets(document.documentElement);

const route = routeOf(location.pathname, location.search, location.hash.slice(1));
if (route.slug === 'frame') {
  (await import('./Frame')).mountFrame();
} else {
  const loaded = await loadPage(route.slug);
  hydrateRoot(
    document.getElementById('root')!,
    <StrictMode>
      <RouterProvider initial={route} loaded={loaded}>
        <App />
      </RouterProvider>
    </StrictMode>,
  );
}
