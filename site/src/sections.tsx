// The sections' chips and where their entries lead (shared by the shell, the overviews and search).
import { IconChip } from '@ds/Design';
import { nav, SECTION_INFO, sectionSlugs } from './data';

export const sectionOf = (slug: string) => nav.pages.find((p) => p.slug === slug)?.section ?? (SECTION_INFO[slug] ? slug : null);
/** Where a section's entry leads: its overview, or its only page. */
export const sectionHref = (id: string) => (sectionSlugs().includes(id) ? `${id}/` : `${nav.pages.find((p) => p.section === id)?.slug ?? ''}/`);

export function SectionChip({ id, size = 'sm' }: { id: string; size?: 'sm' | 'md' | 'lg' }) {
  const info = SECTION_INFO[id];
  return info ? <IconChip icon={info.icon} color={info.color as 1} size={size} className="docs-chip" /> : null;
}

