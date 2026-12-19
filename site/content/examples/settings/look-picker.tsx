// title: LookPicker for corners and shadows
// description: A radio group of look steps, each a small picture with its word. The pictures keep their size; a choice moves nothing.
import { useState } from 'react';
import { LookPicker, SettingsGroup, TextAction } from '@ds/Design';

export default function Example() {
  const [shape, setShape] = useState('medium');
  const [elevation, setElevation] = useState('flat');
  return (
    <SettingsGroup title="Darstellung">
      <LookPicker label="Rundung" kind="shape" value={shape} onChange={setShape}
        action={shape !== 'medium' ? <TextAction onClick={() => setShape('medium')}>Standard</TextAction> : undefined}
        options={[{ value: 'sharp', label: 'Eckig' }, { value: 'medium', label: 'Knapp' }, { value: 'soft', label: 'Weich' }, { value: 'round', label: 'Rund' }, { value: 'rounder', label: 'Sehr rund' }]} />
      <LookPicker label="Schatten" kind="elevation" value={elevation} onChange={setElevation}
        options={[{ value: 'flat', label: 'Aus' }, { value: 'raised', label: 'Leise' }, { value: 'medium', label: 'Mittel' }, { value: 'deep', label: 'Tief' }]} />
    </SettingsGroup>
  );
}
