// title: Amount with a de-CH parser
// description: inputMode="decimal" and a unit; the app reads comma, point and apostrophe and shows the amount in de-CH.
import { useState } from 'react';
import { Field } from '@ds/Design';

/** "1’240,50", "1'240.50", "1240.5" → 1240.5; anything else → null. */
function parseAmount(text: string): number | null {
  const clean = text.replace(/[’'\s]/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{0,2})?$/.test(clean)) return null;
  return Number(clean);
}

const chf = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Example() {
  const [text, setText] = useState('1’240.50');
  const value = parseAmount(text);
  const error = text !== '' && value == null ? 'Bitte einen Betrag wie 1240.50 angeben.' : undefined;
  return (
    <Field
      label="Betrag"
      unit="CHF"
      inputMode="decimal"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => { if (value != null) setText(chf.format(value)); }}
      error={error}
      help="Komma oder Punkt als Dezimalzeichen."
    />
  );
}
