// title: One update in the history
// description: Week or version and date, a title, up to four features, the fixes folded.
import { Disclosure, Group, Icon, IconChip, Row, Status } from '@ds/Design';

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-12)' }} aria-label="Höhenprofil und Karten fürs Funkloch">
      <p style={{ margin: 0, display: 'flex', gap: 'var(--ds-space-8)', alignItems: 'center', color: 'var(--ds-color-text-muted)' }}>
        <span>Version 2.14 · 18. Dezember</span><Status tone="accent" pill>Neu</Status>
      </p>
      <h3 style={{ margin: 0 }}>Höhenprofil und Karten fürs Funkloch</h3>
      <Group label="Neuerungen">
        <Row title="Höhenprofil beim Planen" subtitle="Beim Zeichnen einer Tour siehst du Aufstieg, Abstieg und das Profil der Strecke." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="trending" color="accent" />} />
        <Row title="Karten fürs Funkloch" subtitle="Lade die Karte einer Tour vorab aufs Handy und sieh vorher, wie viel Platz sie braucht." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="upload" color="accent" />} />
      </Group>
      <Disclosure title="Korrekturen" summary="2 kleine Korrekturen" icon="check">
        <p style={{ margin: 0 }}><Icon name="check" /> Hochkant-Fotos stehen wieder aufrecht</p>
      </Disclosure>
    </section>
  );
}
