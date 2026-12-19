// title: Views that are routes
// description: Every item has an href: a nav of links, the current one aria-current="page". Pass link for the app's router link.
import { useState } from 'react';
import { Tabs } from '@ds/Design';

export default function Example() {
  const [view, setView] = useState('offen');
  return (
    <Tabs
      label="Aufgaben"
      value={view}
      onChange={setView}
      link={({ href, className, children, 'aria-current': current, onClick }) => (
        <a href={href} className={className} aria-current={current} onClick={(e) => { e.preventDefault(); onClick?.(); }}>{children}</a>
      )}
      items={[
        { id: 'offen', label: 'Offen', count: 12, href: '#offen' },
        { id: 'woche', label: 'Diese Woche', href: '#woche' },
        { id: 'erledigt', label: 'Erledigt', href: '#erledigt' },
      ]}
    />
  );
}
