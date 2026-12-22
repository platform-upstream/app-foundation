// ?probe=ai: WorkPlan, ApprovalCard and ChangeList with every state one button away, for e2e/ai.spec.ts
import { useState } from 'react';
import { Amount, Button, Chip, ChipRow } from '../foundation/Design.js';
import {
  ApprovalCard, ChangeList, WorkPlan, sureChanges, type ApprovalState, type Change, type PlanState, type PlanStep, type StepState,
} from '../foundation/DesignAi.js';

const STEPS = [['Freie Tage suchen', '7 Tage'], ['Unterkünfte vergleichen', '3 Angebote'], ['Packliste anpassen', '24 Dinge'], ['Ferienmappe anlegen', '5 Dokumente'], ['Aufgaben anlegen', '4 Aufgaben']] as const;
const AT: Record<PlanState, number> = { proposed: 0, running: 2, stopping: 2, stopped: 3, failed: 3, done: 5 };
const FOOT: Record<PlanState, string> = {
  proposed: 'Es passiert nichts, bis du startest', running: 'Schritt 3 von 5', stopping: 'Schritt 3 läuft noch zu Ende', stopped: '3 von 5 erledigt', failed: 'Schritt 4 von 5 hängt', done: 'Alles erledigt in 42 s',
};
const OUTCOME: Record<ApprovalState, string> = {
  waiting: 'Gilt bis heute, 18:00. Danach wird nichts gesendet.', checking: 'Der Termin wird nochmals geprüft …', running: 'Wird gesendet …', done: 'Gesendet um 14:32.',
  failed: 'Nicht gesendet, der Mailserver hat nicht geantwortet.', expired: 'Um 18:00 abgelaufen. Es wurde nichts gesendet.', declined: 'Abgelehnt. Es wurde nichts gesendet.',
};
const CHANGES: readonly Change[] = [
  { id: 'a', title: 'Acme Markt', value: <Amount value={-84.6} />, from: 'Sonstiges', to: 'Lebensmittel', reason: '14 frühere Buchungen gleich' },
  { id: 'b', title: 'Acme Bahn', value: <Amount value={-56} />, from: 'Freizeit', to: 'Mobilität', reason: '9 frühere Buchungen gleich' },
  { id: 'c', title: 'Hofladen Beispiel', value: <Amount value={-31.2} />, from: 'Sonstiges', to: 'Lebensmittel', reason: '3 frühere Buchungen gleich' },
  { id: 'd', title: 'Rechtsschutzversicherungsgesellschaftsangelegenheiten', value: <Amount value={-1234567.89} />, from: 'Rechtsschutzversicherungsgesellschaftsangelegenheiten', to: 'Lebensmittelgrosshandelsgenossenschaftsbeiträge', reason: 'Kein Beleg gefunden', unsure: true },
];

export function Ai() {
  const [plan, setPlan] = useState<PlanState>('proposed');
  const [ask, setAsk] = useState<ApprovalState>('waiting');
  const [picked, setPicked] = useState(() => sureChanges(CHANGES));
  const steps: PlanStep[] = STEPS.map(([title, result], i) => {
    const at = AT[plan];
    const now: StepState = plan === 'failed' ? 'failed' : plan === 'running' || plan === 'stopping' ? 'running' : 'open';
    const state: StepState = i < at ? 'done' : i === at ? now : 'open';
    return { id: title, title, state, result: state === 'done' ? result : undefined, problem: state === 'failed' ? 'Keine Antwort. Die Mappe ist noch nicht angelegt.' : undefined };
  });
  return (
    <div className="ds-stack">
      <ChipRow label="Plan" wrap single>{(Object.keys(AT) as PlanState[]).map((s) => <Chip key={s} selected={plan === s} onClick={() => setPlan(s)}>{`plan ${s}`}</Chip>)}</ChipRow>
      <WorkPlan title="Ferienwoche in den Bergen vorbereiten" note="5 Schritte. Gebucht wird nichts." steps={steps} state={plan} foot={FOOT[plan]}
        actions={<><Button variant="text">Auslassen</Button><Button variant="primary">Weitermachen</Button></>} />
      <WorkPlan title="Mit Einzelheiten" state="proposed" status={{ text: 'Wartet auf dich', tone: 'warning' }}
        steps={[{ id: '1', title: 'Dienst neu starten', state: 'open', detail: <><p>acme/web, dauert etwa 20 s</p><Button size="small">Freigeben</Button></> }, { id: '2', title: 'Speicher erhöhen', state: 'open', detail: 'Von Hand' }]}>
        Der Dienst hat keinen Speicher mehr.
      </WorkPlan>
      <ChipRow label="Freigabe" wrap single>{(Object.keys(OUTCOME) as ApprovalState[]).map((s) => <Chip key={s} selected={ask === s} onClick={() => setAsk(s)}>{`ask ${s}`}</Chip>)}</ChipRow>
      <ApprovalCard why="Die letzte Wartung ist 13 Monate her, empfohlen sind 12." title="Wartungstermin bei Acme Heiztechnik bestätigen?" state={ask} outcome={{ text: OUTCOME[ask] }}
        facts={[{ label: 'Termin', value: 'Di, 12. Januar 2027, 08:30' }, { label: 'Kosten', value: 'CHF 240.00' }, { label: 'Geht an', value: 'service@example.org' }]}
        effect="Es geht eine E-Mail hinaus. Das lässt sich nicht zurückholen."
        actions={ask === 'done' ? undefined : <><Button>Ablehnen</Button><Button variant="primary" busy={ask === 'running' || ask === 'checking'}>{ask === 'expired' ? 'Neu prüfen' : 'E-Mail senden'}</Button></>} />
      <ChangeList changes={CHANGES} selected={picked} onChange={setPicked} />
      <output data-testid="picked">{[...picked].sort().join(' ')}</output>
    </div>
  );
}
