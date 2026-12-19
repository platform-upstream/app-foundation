// title: One value as several switches
import { useState } from 'react';
import { SettingRow, SettingsGroup } from '@ds/Design';

export default function Example() {
  const [lang, setLang] = useState('de');
  return (
    <SettingsGroup title="Allgemein">
      <SettingRow kind="switch" label="Sprache automatisch" checked={lang === 'auto'} onChange={() => setLang('auto')} />
      <SettingRow kind="switch" label="Deutsch" checked={lang === 'de'} onChange={() => setLang('de')} />
      <SettingRow kind="switch" label="Englisch" checked={lang === 'en'} onChange={() => setLang('en')} />
    </SettingsGroup>
  );
}
