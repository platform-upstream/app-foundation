// title: Spark lines
// description: A course without axes; area fills under the line, zero draws the zero line when values cross it, dot marks the last value.
import { Spark } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane ds-stack">
      <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} label="Saldo 8 Wochen, zuletzt CHF 8’240" />
      <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Vermögen 12 Monate, steigend" />
      <Spark values={[1.2, 0.4, -0.8, -0.3, 0.6, 1.4, 0.9]} zero dot={false} label="Saldo pro Monat, um null" />
    </div>
  );
}
