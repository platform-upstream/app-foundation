// title: KiPlace as a pill
// description: A slim entry to ask the AI, at the top of a page; onClick opens the app's own question sheet.
import { useState } from 'react';
import { KiPlace } from '@ds/Design';

export default function Example() {
  const [asked, setAsked] = useState(0);
  return (
    <KiPlace busy={false} pill onClick={() => setAsked((n) => n + 1)}>
      {asked ? `Frage gestellt (${asked})` : 'Frag nach einem Projekt …'}
    </KiPlace>
  );
}
