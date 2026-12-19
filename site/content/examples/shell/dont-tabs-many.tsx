// title: Seven tabs
import { TabBar } from '@ds/DesignShell';

export default function Example() {
  return (
    <TabBar label="Navigation mit sieben Zielen" variant="docked" current="heute" items={[
      { id: 'heute', label: 'Heute', icon: 'house' },
      { id: 'eingang', label: 'Eingang', icon: 'inbox' },
      { id: 'mappen', label: 'Mappen', icon: 'folder' },
      { id: 'suche', label: 'Suche', icon: 'search' },
      { id: 'vertraege', label: 'Verträge', icon: 'fileCheck' },
      { id: 'kalender', label: 'Kalender', icon: 'calendar' },
      { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
    ]} />
  );
}
