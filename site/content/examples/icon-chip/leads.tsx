// title: Row leads
// description: A calendar leaf for a date, a page preview for a document, initials for a person, a logo of any shape, and a logo tile with a fallback.
import { CalendarLead, Group, Initials, LogoLead, LogoTile, PageLead, Row } from '@ds/Design';

const svg = (inner: string, w: number, h: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`)}`;

// A wide word mark and an app icon, drawn in grey tones (opacity only)
const WIDE_LOGO = svg('<rect x="0" y="8" width="24" height="24" rx="6" fill-opacity="0.75"/><rect x="32" y="14" width="88" height="12" rx="6" fill-opacity="0.45"/>', 120, 40);
const APP_ICON = svg('<rect width="64" height="64" fill-opacity="0.7"/><circle cx="32" cy="32" r="14" fill-opacity="0.5"/>', 64, 64);

export default function Example() {
  return (
    <Group label="Beispiele">
      <Row title="Abfallgebühren" subtitle="Gemeinde Beispiel" lead={<CalendarLead month="Nov" day="22" label="22. November" />} meta="überfällig" metaTone="negative" />
      <Row title="Stromrechnung Dezember" subtitle={['12.12.', 'Energie Nord']} lead={<PageLead />} />
      <Row title="Anna Muster" subtitle="Projekt Nord" lead={<Initials name="Anna Muster" />} />
      <Row title="Beispielbank" subtitle="Privatkonto" lead={<LogoLead src={WIDE_LOGO} />} />
      <Row title="Paper" subtitle="App-Icon" lead={<LogoTile src={APP_ICON} fill size="md" />} />
      <Row title="Finance" subtitle="Kein Icon: die Glyphe der Liste" lead={<LogoTile src="" fill size="md" fallback={{ icon: 'chart', color: 1 }} />} />
    </Group>
  );
}
