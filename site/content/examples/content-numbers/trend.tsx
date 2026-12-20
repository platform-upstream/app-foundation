// title: Trend against a period
// description: Trend writes the percentage in de-CH and reads it out with a word; good="down" makes a fall green (costs).
import { Trend } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <Trend value={5.95} label="seit Vormonat" />
      <Trend value={-2.4} label="seit Vormonat" />
      <Trend value={-8.1} good="down" decimals={1} label="Kosten seit Vorjahr" context="ggü. 2025" />
      <Trend value={312} good="down" text="CHF 312.00" label="Mehrkosten" />
    </div>
  );
}
