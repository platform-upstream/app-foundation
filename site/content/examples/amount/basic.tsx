// title: Amounts
// description: Swiss grouping with ’, a real minus, a currency code before the number and a symbol after it; signed, tone, decimals, alt and masked, and a change as a Trend pill.
// cap: none
import { Amount, Group, Row, Trend } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Beträge">
      <Row title="Code vor der Zahl" value={<Amount value={1240.5} unit="CHF" />} />
      <Row title="Symbol nach der Zahl" value={<Amount value={84.6} unit="€" />} />
      <Row title="Ausgabe" value={<Amount value={-3120.75} unit="CHF" />} />
      <Row title="Einnahme" value={<Amount value={6250} unit="CHF" tone="positive" signed />} />
      <Row title="Mit Trend" value={<Amount value={48210.35} unit="CHF" />} meta={<Trend value={5.95} label="Rendite" context="seit Januar" />} />
      <Row title="Ohne Rappen" value={<Amount value={48200} unit="CHF" decimals={0} />} />
      <Row title="Fremdwährung" value={<Amount value={-92.4} unit="CHF" alt="−98.00 €" />} />
      <Row title="Verborgen" value={<Amount value={8240.1} unit="CHF" masked />} />
    </Group>
  );
}
