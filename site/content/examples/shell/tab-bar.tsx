// title: TabBar with a More tab
// description: The docked bar: a mark slides over the chosen tab, its label turns bold without moving a neighbour. A badge counts new items, a dot in the app colour marks something new; More opens the MoreSheet.
import { useState } from 'react';
import { TabBar, type TabItem } from '@ds/DesignShell';

export default function Example() {
  const [current, setCurrent] = useState('heute');
  const items: TabItem[] = [
    { id: 'heute', label: 'Heute', icon: 'house', onClick: () => setCurrent('heute') },
    { id: 'eingang', label: 'Eingang', icon: 'inbox', badge: { count: 3, label: '3 neu' }, onClick: () => setCurrent('eingang') },
    { id: 'mappen', label: 'Mappen', icon: 'folder', badge: { count: 1, label: 'Neue Mappe', dot: true }, onClick: () => setCurrent('mappen') },
    { id: 'suche', label: 'Suche', icon: 'search', onClick: () => setCurrent('suche') },
  ];
  return <TabBar label="Navigation" variant="docked" items={items} current={current} more={{ label: 'Mehr', onClick: () => setCurrent('mehr') }} />;
}
