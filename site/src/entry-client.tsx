// The browser entry: load the data of the prerendered page, then hydrate it.
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { loadPage } from './data';
import { RouterProvider, routeOf } from './router';
import { App } from './App';
import './styles';

const route = routeOf(location.pathname, location.search, location.hash.slice(1));
const loaded = await loadPage(route.slug);
hydrateRoot(
  document.getElementById('root')!,
  <StrictMode>
    <RouterProvider initial={route} loaded={loaded}>
      <App />
    </RouterProvider>
  </StrictMode>,
);
