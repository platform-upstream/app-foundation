// title: Three short values as a segment
import { useState } from 'react';
import { SettingRow, SettingsGroup } from '@ds/Design';

export default function Example() {
  const [lang, setLang] = useState('de');
  return (
    <SettingsGroup title="Allgemein">
      <SettingRow kind="segment" label="Sprache" segmentLabel="Sprache" value={lang} onChange={setLang}
        options={[{ value: 'auto', label: 'Auto' }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
    </SettingsGroup>
  );
}
