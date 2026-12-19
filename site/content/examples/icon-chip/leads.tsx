// title: Row leads
// description: A calendar leaf for a date, a page preview for a document, initials for a person, a logo of any shape, and a logo tile with a fallback.
import { CalendarLead, Group, Initials, LogoLead, LogoTile, PageLead, Row } from '@ds/Design';

const svg = (inner: string, w: number, h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`)}`;

// A wide word mark (a sign and a name) and an app icon, as a bank and an app would send them
const WIDE_LOGO = svg('<rect x="0" y="6" width="28" height="28" rx="7" fill="#0f5bd7"/><path d="M8 26V14l6-4 6 4v12M11 26v-7h6v7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><text x="36" y="27" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#0f2a55">Beispiel</text>', 120, 40);
const APP_ICON = svg('<defs><linearGradient id="a" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#e8590c"/></linearGradient></defs><rect width="64" height="64" fill="url(#a)"/><path d="M20 14h16l10 10v26H20z" fill="#fff"/><path d="M36 14v10h10" fill="#ffd8a8"/><path d="M25 32h14M25 38h14M25 44h9" stroke="#e8590c" stroke-width="2.5" stroke-linecap="round"/>', 64, 64);

export default function Example() {
  return (
    <Group label="Beispiele">
      <Row title="Abfallgebühren" subtitle="Gemeinde Beispiel" lead={<CalendarLead month="Nov" day="22" label="22. November" />} meta="überfällig" metaTone="negative" />
      <Row title="Stromrechnung Dezember" subtitle={['12.12.', 'Energie Nord']} lead={<PageLead />} />
      <Row title="Anna Muster" subtitle="Projekt Nord" lead={<Initials name="Anna Muster" />} />
      <Row title="Beispielbank" subtitle="Privatkonto" lead={<LogoLead src={WIDE_LOGO} />} />
      <Row title="Paper" subtitle="App-Icon" lead={<LogoTile src={APP_ICON} fill size="md" />} />
      <Row title="Finance" subtitle="Ohne Logo" lead={<LogoTile src="" fill size="md" fallback={{ icon: 'chart', color: 1 }} />} />
    </Group>
  );
}
