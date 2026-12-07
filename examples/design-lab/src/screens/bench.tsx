// Benchmark: a list of 1000 rows (`?route=list&bench=1000`). The perf test in e2e/perf.spec.ts
// measures the tab switch onto it, a sheet over it and Back with the scroll position.
import { Amount, Group, IconChip, MonthHead, Row } from '../foundation/Design.js';
import { madeUpRows } from '../lab.js';

const WORDS = ['Miete', 'Einkauf', 'Strom', 'Versicherung', 'Abo', 'Werkstatt', 'Apotheke', 'Bahn'] as const;

export function BenchList({ count, open }: { count: number; open: () => void }) {
  const rows = madeUpRows(count, WORDS);
  const months = Math.ceil(count / 100);
  return (
    <>
      {Array.from({ length: months }, (_, m) => (
        <section key={m} data-bench-month={m}>
          <MonthHead title={`Monat ${m + 1}`} count={Math.min(100, count - m * 100)} />
          <Group long>
            {rows.slice(m * 100, m * 100 + 100).map((r) => (
              <Row key={r.id} title={r.title} subtitle={[`${r.day}. Tag`, 'Beispielkonto']} lead={<IconChip icon="wallet" color={r.color} />}
                value={<Amount value={r.value} />} onClick={open} />
            ))}
          </Group>
        </section>
      ))}
    </>
  );
}
