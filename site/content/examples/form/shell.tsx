// title: An own control in the field frame
// description: FieldShell gives an app's own control the label, help and error of every field; the control takes the id and points to the help by `${id}-help`; its own layout (here an amount, centred and end-aligned) stays the app's.
import { FieldShell } from '@ds/Design';
import { formatAmount } from '@ds/design-core';

export default function Example() {
  const total = 1240.5 + 84.6;
  return (
    <FieldShell id="ex-total" label="Total" help="Betrag und Rückerstattung zusammen">
      <output id="ex-total" className="ds-input" aria-describedby="ex-total-help" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>{formatAmount(total)} CHF</output>
    </FieldShell>
  );
}
