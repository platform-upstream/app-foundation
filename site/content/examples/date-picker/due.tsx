// title: A date ahead
// description: A due date starts today (min): the quick picks look ahead (Heute, Morgen, Monatsende) and the calendar greys the past. A date years ahead ("Zinsbindung bis") gets no quick picks.
import { useEffect, useState } from 'react';
import { DatePicker } from '@ds/DesignForm';

const iso = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

export default function Example() {
  // Today is the browser's (the prerendered page has no date yet)
  const [today, setToday] = useState<string>();
  const [due, setDue] = useState<string | null>(null);
  const [fixed, setFixed] = useState<string | null>('2031-05-30');
  useEffect(() => { setToday(iso(0)); setDue(iso(14)); }, []);
  return (
    <div className="ds-stack">
      <DatePicker label="Fällig am" value={due} onChange={setDue} min={today} help="Wann die Rechnung bezahlt sein muss" />
      <DatePicker label="Zinsbindung bis" value={fixed} onChange={setFixed} min={today} quick={[]} />
    </div>
  );
}
