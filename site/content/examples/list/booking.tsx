// title: Booking rows with metaLine, unread and swipe
// description: Name and amount on the first line, the category under both; middle shows the purpose from 744 on. Swipe the first row left or right (finger or mouse) for its actions.
import { useState } from 'react';
import { Amount, Group, IconChip, Row } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [unread, setUnread] = useState(true);
  return (
    <Group label="Buchungen">
      <Row
        unread={unread}
        lead={<IconChip icon="cart" color={2} />}
        title="Supermarkt Beispiel"
        subtitle="Lebensmittel"
        metaLine
        middle="Wocheneinkauf, Karte, 4. Dezember"
        value={<Amount value={-84.6} />}
        onClick={() => toast('Buchung')}
        swipe={{
          start: [{ label: unread ? 'Gelesen' : 'Ungelesen', icon: 'mailOpen', tone: 'accent', onAction: () => setUnread((u) => !u) }],
          end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert') }],
        }}
      />
      <Row
        lead={<IconChip icon="landmark" color={5} />}
        title="Acme AG"
        subtitle="Lohn"
        metaLine
        middle="Lohn Dezember"
        value={<Amount value={6250} tone="positive" signed />}
        onClick={() => toast('Buchung')}
      />
      <Row
        lead={<IconChip icon="ticket" color={4} />}
        title="Bahn"
        subtitle="Mobilität"
        metaLine
        middle="Halbtax, 3. Dezember"
        value={<Amount value={-20.3} />}
        onClick={() => toast('Buchung')}
      />
    </Group>
  );
}
