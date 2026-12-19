// title: A permission in context
// description: The system asks for notifications when the person turns reminders on, not at the first start. Refused, the switch goes back and a Banner says where to allow it.
import { useState } from 'react';
import { Banner, Group, Row } from '@ds/Design';

export default function Example() {
  const [remind, setRemind] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const turn = (on: boolean) => {
    if (!on) { setRemind(false); return; }
    // In the app: const answer = await Notification.requestPermission(); here it is refused
    setRemind(false);
    setBlocked(true);
  };
  return (
    <div className="ds-stack">
      <Group label="Erinnerungen">
        <Row title="Erinnern vor Fälligkeit" subtitle="Eine Mitteilung 3 Tage vorher" toggle={{ checked: remind, onChange: turn }} />
      </Group>
      {blocked && <Banner icon="bell">Mitteilungen sind für diese App blockiert. Erlauben in den Einstellungen des Browsers, dann den Schalter wieder einschalten.</Banner>}
    </div>
  );
}
