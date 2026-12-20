// Captured app screens (site/public/screens, made by scripts/screens.mjs) in the site's brand and theme.
import { useEffect, useState } from 'react';
import { BASE } from './data';
import { useSharedPrefs, type BrandId } from './prefs';

/** Desktop screens captured in every brand too (scripts/screens.mjs BRANDED_DESKTOP): the home page's templates tile. */
const BRANDED_DESKTOP = ['overview'];

/**
 * A captured screen in the site's brand and theme. Both themes are in the page (CSS shows the one
 * that fits); the brand comes from the stored choice after hydration (Finance in the HTML), as
 * AVIF only, with Finance's WebP as the fallback. Every phone screen and the desktop screens in
 * BRANDED_DESKTOP exist per brand.
 */
export function Shot({ name, kind, brand, eager }: { name: string; kind: 'phone' | 'desktop'; brand?: BrandId; eager?: boolean }) {
  const own = !!brand && brand !== 'finance' && (kind === 'phone' || BRANDED_DESKTOP.includes(name));
  const img = (theme: 'light' | 'dark') => (
    <picture className="docs-shot" data-theme-img={theme}>
      <source type="image/avif" srcSet={`${BASE}screens/${name}-${kind}${own ? `-${brand}` : ''}-${theme}.avif`} />
      <img src={`${BASE}screens/${name}-${kind}-${theme}.webp`} alt="" width={kind === 'phone' ? 390 : 960} height={kind === 'phone' ? 844 : 600} loading={eager && theme === 'light' ? 'eager' : 'lazy'} fetchPriority={eager && theme === 'light' ? 'high' : undefined} decoding={eager ? 'sync' : 'async'} draggable={false} />
    </picture>
  );
  return <>{img('light')}{img('dark')}</>;
}

/** The stored brand, read after hydration so the server's HTML (Finance) matches the first render. */
export function useBrandAfterMount(): BrandId {
  const { brand } = useSharedPrefs();
  const [shown, setShown] = useState<BrandId>('finance');
  useEffect(() => setShown(brand), [brand]);
  return shown;
}

