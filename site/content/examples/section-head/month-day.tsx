// title: Month and day heads
// description: MonthHead parts a long list by month (count and a side figure); DayHead parts it by day with the day's sum.
import { Amount, DayHead, Group, IconChip, MonthHead, Row } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <MonthHead title="Dezember 2026" count={24} side={<Amount value={-3120.75} unit="CHF" />} />
      <DayHead title="Montag, 1. Dezember" sum={<Amount value={-62.4} unit="CHF" />} />
      <Group>
        <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" lead={<IconChip icon="cart" color={3} />} value={<Amount value={-42.1} />} meta="09:41" />
        <Row title="Bahn" subtitle="Mobilität" lead={<IconChip icon="ticket" color={4} />} value={<Amount value={-20.3} />} meta="07:12" />
      </Group>
      <DayHead title="Freitag, 28. November" sum={<Amount value={6200} unit="CHF" tone="positive" />} />
      <Group>
        <Row title="Lohn" subtitle="Acme AG" lead={<IconChip icon="wallet" color="accent" />} value={<Amount value={6200} tone="positive" signed />} />
      </Group>
    </div>
  );
}
