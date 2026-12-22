// title: A plan from proposal to result
// description: The same card before, during and after the run. In an app the state comes from the run; here the buttons move it on.
import { useState } from 'react';
import { Button } from '@ds/Design';
import { WorkPlan, type PlanStep } from '@ds/DesignAi';

const STEPS = [['Unterkünfte vergleichen', '3 Angebote'], ['Packliste anpassen', '24 Dinge'], ['Aufgaben anlegen', '4 Aufgaben']] as const;

export default function Example() {
  const [at, setAt] = useState(-1);
  const state = at < 0 ? 'proposed' : at >= STEPS.length ? 'done' : 'running';
  const steps: PlanStep[] = STEPS.map(([title, result], i) => ({
    id: title, title, state: i < at ? 'done' : i === at ? 'running' : 'open', result: i < at ? result : undefined,
  }));
  return (
    <WorkPlan title="Ferienwoche vorbereiten" note="3 Schritte. Gebucht wird nichts." steps={steps} state={state}
      foot={state === 'proposed' ? 'Es passiert nichts, bis du startest' : state === 'done' ? 'Alles erledigt' : `Schritt ${at + 1} von ${STEPS.length}`}
      actions={state === 'proposed' ? <Button variant="primary" onClick={() => setAt(0)}>Starten</Button>
        : state === 'done' ? <Button onClick={() => setAt(-1)}>Von vorn</Button>
          : <Button onClick={() => setAt((n) => n + 1)}>Nächster Schritt</Button>} />
  );
}
