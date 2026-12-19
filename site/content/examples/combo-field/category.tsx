// title: A category from many
// description: On a phone the field opens a sheet with a search and the grouped list; from 744 it is a combo box that filters as you type.
import { useState } from 'react';
import { ComboField, type ComboOption } from '@ds/DesignForm';

const CATEGORIES: ComboOption[] = [
  { value: 'lebensmittel', label: 'Lebensmittel', icon: 'basket', color: 4, hint: 'Migros, Coop, Markt', group: 'Haushalt' },
  { value: 'drogerie', label: 'Drogerie', icon: 'heart', color: 6, group: 'Haushalt' },
  { value: 'miete', label: 'Miete', icon: 'building', color: 1, group: 'Wohnen' },
  { value: 'strom', label: 'Strom', icon: 'zap', color: 3, group: 'Wohnen' },
  { value: 'oev', label: 'ÖV-Abo', icon: 'ticket', color: 2, hint: 'GA, Halbtax, Verbund', group: 'Mobilität' },
  { value: 'velo', label: 'Velo', icon: 'bike', color: 4, group: 'Mobilität' },
];

export default function Example() {
  const [category, setCategory] = useState<string | null>('miete');
  return <ComboField label="Kategorie" options={CATEGORIES} value={category} onChange={setCategory} placeholder="Kategorie wählen" />;
}
