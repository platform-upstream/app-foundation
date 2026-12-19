// title: Native select
// description: The system picker in the field frame, as high as a Field; options as children.
import { useState } from 'react';
import { Select } from '@ds/Design';

export default function Example() {
  const [currency, setCurrency] = useState('CHF');
  return (
    <Select label="Währung" value={currency} onChange={(e) => setCurrency(e.target.value)} help="Die Systemauswahl des Geräts.">
      <option value="CHF">Schweizer Franken</option>
      <option value="EUR">Euro</option>
      <option value="USD">US-Dollar</option>
    </Select>
  );
}
