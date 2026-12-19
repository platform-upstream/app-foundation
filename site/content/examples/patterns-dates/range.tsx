// title: A period of its own
// description: A DateRangePicker: start and end typed in one frame or picked in one calendar; values as YYYY-MM-DD, an end before the start is an error at once.
import { useState } from 'react';
import { DateRangePicker, type DateRangeValue } from '@ds/DesignForm';

export default function Example() {
  const [range, setRange] = useState<DateRangeValue | null>({ start: '2026-12-01', end: '2026-12-31' });
  return <DateRangePicker label="Zeitraum" value={range} onChange={setRange} startName="von" endName="bis" />;
}
