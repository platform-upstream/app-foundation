// The lab has no server: AppInfo reads two files, the public build (version.json, as /version) and
// the signed-in answer with the facts (api/version.json, as /api/version). ?data=demo is an app in
// demo mode: its header goes with both reads, as with every other request of such an app.
import type { AppInfoProps } from './foundation/DesignAppInfo.js';

export function labVersionRoutes(): Pick<AppInfoProps, 'endpoint' | 'factsEndpoint' | 'headers'> {
  const demo = new URLSearchParams(location.search).get('data') === 'demo';
  return { endpoint: 'version.json', factsEndpoint: 'api/version.json', headers: demo ? { 'X-Lab-Dataset': 'demo' } : undefined };
}
