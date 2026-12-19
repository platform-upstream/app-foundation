// title: Trends
// description: A change as a pill: green up, red down, muted at zero. good="down" for costs and debt; text for an amount; context for the comparison.
import { Amount, Group, Row, Trend } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Konten">
      <Row title="Depot" subtitle="Wertschriften" value={<Amount value={48210.35} unit="CHF" />} meta={<Trend value={5.95} label="Rendite" context="seit Januar" />} />
      <Row title="Nebenkosten" subtitle="Projekt Nord" value={<Amount value={-1234} unit="CHF" decimals={0} />} meta={<Trend value={12.4} good="down" label="Kosten" text="CHF 134" context="ggü. 2025" />} />
      <Row title="Hypothek" subtitle="Restschuld" value={<Amount value={-412000} unit="CHF" decimals={0} />} meta={<Trend value={-3.1} good="down" label="Schulden" />} />
      <Row title="Sparkonto" subtitle="Zins" value={<Amount value={12500} unit="CHF" />} meta={<Trend value={0} label="Veränderung" />} />
    </Group>
  );
}
