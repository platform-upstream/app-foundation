// title: A date with its calendar open
// description: The field and the calendar its button opens (a sheet on a phone, a popover from 744), shown open in place. Days after today (max) are greyed; Heute and Gestern pick at once.
// layout: calendar
// cap: none
import { useEffect, useState, useSyncExternalStore } from 'react';
import { I18nProvider } from 'react-aria-components';
import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';
import { DatePicker } from '@ds/DesignForm';
import CalendarPanel from '@ds/DesignCalendar';

const never = () => () => {};
const iso = (back = 0) => today(getLocalTimeZone()).subtract({ days: back }).toString();

export default function Example() {
  const [date, setDate] = useState<string | null>('2026-12-06');
  // Today only in the browser (a prerendered page can be from another day): no max until then
  const max = useSyncExternalStore(never, () => iso(), () => undefined);
  // The panel takes the focus as it opens; shown in place it stays inert for that first moment
  const [live, setLive] = useState(false);
  useEffect(() => { if (max) setLive(true); }, [max]);
  return (
    <>
      <DatePicker label="Datum" value={date} onChange={setDate} max={max} quick={['today', 'yesterday']} help="Wann die Buchung belastet wurde" />
      <I18nProvider locale="de-CH">
        <div className="ds-calpop" inert={!live}>
          <CalendarPanel key={max ?? 'later'} value={date ? parseDate(date) : null} onChange={(d) => setDate((d as CalendarDate).toString())}
            maxValue={max ? parseDate(max) : null} quickLabel="Schnellwahl"
            quick={[{ label: 'Heute', onPick: () => setDate(iso()) }, { label: 'Gestern', onPick: () => setDate(iso(1)) }]} />
        </div>
      </I18nProvider>
    </>
  );
}
