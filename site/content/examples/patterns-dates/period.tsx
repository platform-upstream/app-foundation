// title: A period and its list
// description: A Segment picks the kind of period; MonthHead names it with its count and sum, DayHead parts it by day. The heads are absolute dates.
import { useState } from 'react';
import { Amount, DayHead, Group, MonthHead, Row, Segment } from '@ds/Design';

const TITLE: Record<string, string> = { woche: '14.–20. Dezember 2026', monat: 'Dezember 2026', jahr: '2026' };
const SUM: Record<string, number> = { woche: -146.9, monat: -3120.75, jahr: -38412.3 };
const COUNT: Record<string, number> = { woche: 3, monat: 24, jahr: 412 };

export default function Example() {
  const [period, setPeriod] = useState('monat');
  return (
    <div className="ds-stack">
      <Segment label="Zeitraum" value={period} onChange={setPeriod} options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]} />
      <div>
        <MonthHead title={TITLE[period]} count={COUNT[period]} side={<Amount value={SUM[period]!} unit="CHF" />} />
        <DayHead title="Freitag, 18. Dezember" sum={<Amount value={-62.4} />} />
        <Group>
          <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" value={<Amount value={-42.1} />} meta="17:41" />
          <Row title="Bahn" subtitle="Mobilität" value={<Amount value={-20.3} />} meta="07:12" />
        </Group>
      </div>
    </div>
  );
}
