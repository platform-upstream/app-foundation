// title: An approval that can run out
// description: Why, what exactly, until when. Once it has run out it is checked again before it can be given.
import { useState } from 'react';
import { Button } from '@ds/Design';
import { ApprovalCard, type ApprovalState } from '@ds/DesignAi';

const OUTCOME: Partial<Record<ApprovalState, string>> = {
  waiting: 'Gilt bis heute, 18:00. Danach wird nichts gesendet.',
  expired: 'Um 18:00 abgelaufen. Es wurde nichts gesendet.',
  done: 'Gesendet um 14:32.',
};

export default function Example() {
  const [state, setState] = useState<ApprovalState>('waiting');
  return (
    <ApprovalCard why="Die letzte Wartung ist 13 Monate her." title="Wartungstermin bestätigen?" state={state} outcome={{ text: OUTCOME[state] }}
      facts={[{ label: 'Termin', value: 'Di, 12. Januar, 08:30' }, { label: 'Kosten', value: 'CHF 240.00' }, { label: 'Geht an', value: 'service@example.org' }]}
      effect="Es geht eine E-Mail hinaus. Das lässt sich nicht zurückholen."
      actions={state === 'waiting' ? <><Button onClick={() => setState('expired')}>Ablaufen lassen</Button><Button variant="primary" onClick={() => setState('done')}>E-Mail senden</Button></>
        : state === 'expired' ? <Button variant="primary" onClick={() => setState('waiting')}>Neu prüfen</Button> : undefined} />
  );
}
