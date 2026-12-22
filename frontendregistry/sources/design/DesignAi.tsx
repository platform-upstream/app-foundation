// Work the AI proposes and the person decides (app-foundation registry module `design`): WorkPlan,
// ApprovalCard and ChangeList. They show what the app hands them; the run, its clock and what a
// button does stay in the app. A file of its own: only pages with such work load it.
// Registry-owned: do not edit in an application; `frontend-registry check` fails on any change.
import { useId, useState, type ReactNode } from 'react';
import { Icon, KeyValue, SectionHead, Status, TextAction, type IconLike, type KeyValueItem, type Tone } from './Design.js';

const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(' ');

/** Where one step stands. */
export type StepState = 'open' | 'running' | 'done' | 'failed' | 'skipped';
/** Where the whole plan stands. */
export type PlanState = 'proposed' | 'running' | 'stopping' | 'stopped' | 'failed' | 'done';

export interface PlanStep {
  id: string;
  /** What is done, as an action ("Unterkünfte vergleichen"). */
  title: ReactNode;
  state: StepState;
  /** A short result at the end of the line ("3 Angebote"). */
  result?: ReactNode;
  /** Why the step failed, in the negative tone under it. */
  problem?: ReactNode;
  /** More about the step under its title: facts, a diff, a button of its own. */
  detail?: ReactNode;
}

/** The words of a plan; the app passes its own language. */
export interface WorkPlanText {
  state: Record<PlanState, string>;
  /** Read out after a step's title. */
  step: Record<StepState, string>;
  /** Opens the steps of a finished plan. */
  show: (count: number) => string;
}

export const WORK_PLAN_TEXT_DE: WorkPlanText = {
  state: { proposed: 'Vorschlag', running: 'Läuft', stopping: 'Stoppt', stopped: 'Gestoppt', failed: 'Hängt', done: 'Erledigt' },
  step: { open: 'offen', running: 'läuft', done: 'erledigt', failed: 'fehlgeschlagen', skipped: 'übersprungen' },
  show: (count) => (count === 1 ? '1 Schritt ansehen' : `${count} Schritte ansehen`),
};

const PLAN_TONE: Partial<Record<PlanState, 'accent' | Tone>> = { running: 'accent', stopping: 'accent', failed: 'negative', done: 'positive' };
const STEP_ICON: Partial<Record<StepState, string>> = { done: 'check', failed: 'alert', skipped: 'minus' };

export interface WorkPlanProps {
  /** What the plan achieves. */
  title: ReactNode;
  /** One muted line under the title: the reach of the plan and what it leaves alone. */
  note?: ReactNode;
  /** All steps in their order, from the proposal on. */
  steps: readonly PlanStep[];
  /** Where the plan stands; the app takes it from its run. */
  state: PlanState;
  /** The state in the app's own words and tone instead of the one from `state`. */
  status?: { text: ReactNode; tone?: 'accent' | Tone };
  /** The line beside the buttons: "Schritt 3 von 5", the reason, the outcome. Read out when it changes. */
  foot?: ReactNode;
  /** The buttons of this state (start, stop, go on); one of them filled. */
  actions?: ReactNode;
  /** Between the head and the steps: what was found, a notice. */
  children?: ReactNode;
  /** A finished plan folds its steps away behind one line (default true). */
  foldDone?: boolean;
  /** The heading's level on the page (default 2). */
  level?: 2 | 3 | 4;
  /** The words in another language (default `WORK_PLAN_TEXT_DE`). */
  text?: WorkPlanText;
  id?: string;
  className?: string;
}

/** A plan of the AI: proposed with all its steps, then the same card shows how far it is. */
export function WorkPlan({ title, note, steps, state, status, foot, actions, children, foldDone = true, level = 2, text = WORK_PLAN_TEXT_DE, id, className }: WorkPlanProps) {
  const uid = useId();
  const Heading = `h${level}` as 'h2' | 'h3' | 'h4';
  const folds = foldDone && state === 'done' && steps.length > 0;
  // Opened by hand it stays open for as long as the plan is done, not into its next run
  const [opened, setOpened] = useState(false);
  if (!folds && opened) setOpened(false);
  const open = !folds || opened;
  const shown = status ?? { text: text.state[state], tone: PLAN_TONE[state] };
  // Steps with more than a line get a hairline between them and no reserved column for results
  const details = steps.some((s) => s.detail != null);
  return (
    <section className={cx('ds-aicard', 'ds-plan', className)} id={id} aria-labelledby={`${uid}-t`} data-state={state}>
      <header className="ds-aicard__head">
        <Heading id={`${uid}-t`}>{title}</Heading>
        <Status pill tone={shown.tone}>{shown.text}</Status>
        {note != null && <p>{note}</p>}
      </header>
      {children != null && <div className="ds-plan__body">{children}</div>}
      {folds && (
        <button type="button" className="ds-plan__fold" aria-expanded={open} aria-controls={`${uid}-s`} onClick={() => setOpened(!opened)}>
          <span>{text.show(steps.length)}</span>
          <Icon name="chevD" />
        </button>
      )}
      {steps.length > 0 && (
        <div className="ds-plan__wrap" data-open={open ? '' : undefined} id={`${uid}-s`} inert={!open || undefined}>
          <ol className="ds-plan__steps" data-wide={details ? '' : undefined}>
            {steps.map((s, i) => (
              <li key={s.id} data-state={s.state} aria-current={s.state === 'running' ? 'step' : undefined}>
                <span className="ds-plan__mark" aria-hidden="true">{STEP_ICON[s.state] ? <Icon name={STEP_ICON[s.state]!} /> : s.state === 'open' ? i + 1 : null}</span>
                <span className="ds-plan__title">{s.title}<span className="ds-sr">, {text.step[s.state]}</span></span>
                {s.result != null && <span className="ds-plan__result">{s.result}</span>}
                {s.problem != null && <span className="ds-plan__problem">{s.problem}</span>}
                {s.detail != null && <div className="ds-plan__detail">{s.detail}</div>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {(foot != null || actions != null) && (
        <footer className="ds-plan__foot">
          <span aria-live="polite">{foot}</span>
          {actions != null && <div>{actions}</div>}
        </footer>
      )}
    </section>
  );
}

/** Where an approval stands. `checking`: looked at again after it ran out. */
export type ApprovalState = 'waiting' | 'checking' | 'running' | 'done' | 'failed' | 'expired' | 'declined';

export interface ApprovalCardProps {
  /** Why the person is asked now, the first line of the card. */
  why?: ReactNode;
  /** The question ("Wartungstermin bestätigen?"). */
  title: ReactNode;
  /** Exactly what will be done: when, how much, to whom. */
  facts: KeyValueItem[];
  /** What happens on yes, and whether it can be undone. Gone once it is decided. */
  effect?: ReactNode;
  /** Where the approval stands; the app takes it from its server, the end of its time too. */
  state: ApprovalState;
  /** The state in a sentence: until when it holds, what was done, what was not. Read out when it changes. */
  outcome: { text: ReactNode; icon?: IconLike; tone?: 'positive' | 'negative' | 'warning' };
  /** The buttons of this state; none once it is done. */
  actions?: ReactNode;
  /** The heading's level on the page (default 2). */
  level?: 2 | 3 | 4;
  id?: string;
  className?: string;
}

const OUTCOME: Record<ApprovalState, { icon: string; tone?: 'positive' | 'negative' | 'warning' }> = {
  waiting: { icon: 'clock' }, checking: { icon: 'refresh' }, running: { icon: 'send' }, done: { icon: 'checkCircle', tone: 'positive' },
  failed: { icon: 'alert', tone: 'negative' }, expired: { icon: 'clock', tone: 'warning' }, declined: { icon: 'xCircle' },
};

/** One step that needs a yes: why it is asked, exactly what happens, and until when the yes holds. */
export function ApprovalCard({ why, title, facts, effect, state, outcome, actions, level = 2, id, className }: ApprovalCardProps) {
  const uid = useId();
  const Heading = `h${level}` as 'h2' | 'h3' | 'h4';
  const over = state === 'done' || state === 'declined';
  const icon = outcome.icon ?? OUTCOME[state].icon;
  return (
    <section className={cx('ds-aicard', 'ds-approval', className)} id={id} aria-labelledby={`${uid}-t`} data-state={state} aria-busy={state === 'running' || state === 'checking' || undefined}>
      {why != null && <p className="ds-approval__why"><Icon name="info" /><span>{why}</span></p>}
      <header className="ds-aicard__head ds-aicard__head--plain"><Heading id={`${uid}-t`}>{title}</Heading></header>
      <div className="ds-approval__facts" data-off={state === 'expired' || over ? '' : undefined}><KeyValue dense items={facts} /></div>
      {effect != null && !over && <p className="ds-approval__effect">{effect}</p>}
      <div className="ds-approval__outcome" data-tone={outcome.tone ?? OUTCOME[state].tone} aria-live="polite">{typeof icon === 'string' ? <Icon name={icon} /> : icon}<span>{outcome.text}</span></div>
      {actions != null && <div className="ds-approval__actions">{actions}</div>}
    </section>
  );
}

export interface Change {
  id: string;
  /** What is changed ("Acme Markt"). */
  title: ReactNode;
  /** Its figure at the end of the line. */
  value?: ReactNode;
  /** The value now. */
  from: string;
  /** The proposed value; changes to the same value stand together under it. */
  to: string;
  /** What the proposal rests on ("14 frühere Buchungen gleich"). */
  reason?: ReactNode;
  /** The AI is not sure: the change stands apart, at the end, and is not chosen beforehand. */
  unsure?: boolean;
}

export interface ChangeListText {
  /** The heading over the unsure ones. */
  unsure: string;
  /** Before the value now, where the heading already names the new one. */
  before: string;
  all: string;
  none: string;
  /** Read out around the two values: "von A zu B". */
  from: string;
  to: string;
}

export const CHANGE_LIST_TEXT_DE: ChangeListText = { unsure: 'Bitte prüfen', before: 'bisher', all: 'Alle', none: 'Keine', from: 'von', to: 'zu' };

export interface ChangeListProps {
  /** The proposed changes, in the order they stand inside their group. */
  changes: readonly Change[];
  /** The ids that are chosen; start with `sureChanges(changes)`. */
  selected: ReadonlySet<string>;
  /** Gets the new set after a tap on a line, or on all or none of a group. */
  onChange: (selected: ReadonlySet<string>) => void;
  /** The words in another language (default `CHANGE_LIST_TEXT_DE`). */
  text?: ChangeListText;
  className?: string;
}

/** The ids chosen beforehand: every change the AI is sure of. */
export function sureChanges(changes: readonly Change[]): ReadonlySet<string> {
  return new Set(changes.filter((c) => !c.unsure).map((c) => c.id));
}

/** Many changes of the AI to check at once, grouped by their new value; the unsure ones apart at the
 *  end. The button that takes them is the page's own (an `ActionBar`), with their number. */
export function ChangeList({ changes, selected, onChange, text = CHANGE_LIST_TEXT_DE, className }: ChangeListProps) {
  const set = (ids: readonly string[], on: boolean) => {
    const next = new Set(selected);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    onChange(next);
  };
  const sure = changes.filter((c) => !c.unsure);
  const groups = [...new Set(sure.map((c) => c.to))].map((to) => ({ key: `to:${to}`, title: to, list: sure.filter((c) => c.to === to), unsure: false }));
  const unsure = changes.filter((c) => c.unsure);
  if (unsure.length) groups.push({ key: 'unsure', title: text.unsure, list: unsure, unsure: true });
  return (
    <div className={cx('ds-changes', className)}>
      {groups.map((g) => {
        const ids = g.list.map((c) => c.id);
        const all = ids.every((id) => selected.has(id));
        return (
          <section key={g.key} aria-label={g.title}>
            <SectionHead title={g.title} count={g.list.length} action={<TextAction aria-label={`${all ? text.none : text.all}, ${g.title}`} onClick={() => set(ids, !all)}>{all ? text.none : text.all}</TextAction>} />
            <ul className="ds-aicard ds-changes__list">
              {g.list.map((c) => (
                <li key={c.id}>
                  <button type="button" className="ds-change" role="checkbox" aria-checked={selected.has(c.id)} onClick={() => set([c.id], !selected.has(c.id))}>
                    <span className="ds-check" aria-hidden="true"><Icon name="check" /></span>
                    <span className="ds-change__title">{c.title}</span>
                    {c.value != null && <span className="ds-change__value">{c.value}</span>}
                    <span className="ds-change__values">
                      {g.unsure
                        ? <><span className="ds-sr">{text.from} </span><s>{c.from}</s><Icon name="arrowRight" /><span className="ds-sr">{text.to} </span><strong>{c.to}</strong></>
                        : <>{text.before} {c.from}</>}
                    </span>
                    {c.reason != null && <span className="ds-change__reason">{c.reason}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
