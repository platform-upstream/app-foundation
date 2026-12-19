// title: Four tabs and More
import { TabBar } from '@ds/DesignShell';

export default function Example() {
  return (
    <TabBar label="Navigation mit vier Zielen" variant="docked" current="heute" more={{ label: 'Mehr', onClick: () => undefined }} items={[
      { id: 'heute', label: 'Heute', icon: 'house' },
      { id: 'eingang', label: 'Eingang', icon: 'inbox' },
      { id: 'mappen', label: 'Mappen', icon: 'folder' },
      { id: 'suche', label: 'Suche', icon: 'search' },
    ]} />
  );
}
