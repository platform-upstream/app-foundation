// title: A settings page
// description: Groups of rows under section heads at the form width: a switch, a segment for two or three short values, a choice in a list sheet, links to pages below.
import { useState } from 'react';
import { SettingRow, SettingsGroup, SettingsPage } from '@ds/Design';

export default function Example() {
  const [lang, setLang] = useState('auto');
  const [compact, setCompact] = useState(false);
  const [start, setStart] = useState('heute');
  return (
    <SettingsPage label="Einstellungen">
      <SettingsGroup title="Allgemein" id="set-general">
        <SettingRow kind="segment" icon="textSize" label="Sprache" segmentLabel="Sprache" value={lang} onChange={setLang}
          options={[{ value: 'auto', label: 'Auto' }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
        <SettingRow kind="switch" icon="listChecks" label="Kompakte Listen" hint="Mehr Zeilen auf einen Blick" checked={compact} onChange={setCompact} />
      </SettingsGroup>
      <SettingsGroup title="App" id="set-app" foot="Die Startseite gilt auf allen Geräten.">
        <SettingRow kind="choice" icon="house" label="Startseite" value={start} onChange={setStart} closeLabel="Schliessen"
          options={[{ value: 'heute', label: 'Heute' }, { value: 'eingang', label: 'Eingang' }, { value: 'mappen', label: 'Mappen' }]} />
      </SettingsGroup>
      <SettingsGroup title="Verbindungen" id="set-links">
        <SettingRow kind="link" icon="mail" label="Postfach" value="verbunden" onClick={() => undefined} />
        <SettingRow kind="link" icon="database" label="Daten und Import" onClick={() => undefined} />
      </SettingsGroup>
    </SettingsPage>
  );
}
