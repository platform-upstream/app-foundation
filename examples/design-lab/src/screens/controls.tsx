// The form controls of Paket B (React Aria behaviour, the module's look) in one booking form with
// made-up values: AmountField with sign and currency, DatePicker and DateRangePicker, ComboField,
// RadioGroupField, CheckboxGroupField, CheckboxField, Form with a zod schema. The e2e cases of the
// controls review (e2e/controls.spec.ts) run here.
import { useState } from 'react';
import { z } from 'zod';
import { toast } from '../foundation/toast.js';
import { AmountField, Button, ButtonRow, FieldRow, Form, IconChip, SectionHead, Sheet, formErrors } from '../foundation/Design.js';
import { CheckboxField, CheckboxGroupField, ComboField, DateField, DatePicker, DateRangePicker, RadioGroupField, type ComboOption, type DateRangeValue } from '../foundation/DesignForm.js';
import { formatAmount } from '../foundation/design-core.js';

const CATEGORIES: ComboOption[] = [
  { value: 'lebensmittel', label: 'Lebensmittel', icon: 'basket', color: 4, hint: 'Migros, Coop, Markt', group: 'Haushalt' },
  { value: 'drogerie', label: 'Drogerie', icon: 'heart', color: 6, group: 'Haushalt' },
  { value: 'moebel', label: 'Haushalt & Möbel', icon: 'house', color: 1, group: 'Haushalt' },
  { value: 'miete', label: 'Miete', icon: 'building', color: 1, group: 'Wohnen' },
  { value: 'nebenkosten', label: 'Nebenkosten', icon: 'receipt', color: 1, group: 'Wohnen' },
  { value: 'strom', label: 'Strom', icon: 'zap', color: 3, group: 'Wohnen' },
  { value: 'internet', label: 'Internet & Handy', icon: 'rss', color: 2, group: 'Wohnen' },
  { value: 'oev', label: 'ÖV-Abo', icon: 'ticket', color: 2, hint: 'GA, Halbtax, Verbund', group: 'Mobilität' },
  { value: 'tanken', label: 'Tanken', icon: 'fuel', color: 3, group: 'Mobilität' },
  { value: 'velo', label: 'Velo', icon: 'bike', color: 4, group: 'Mobilität' },
  { value: 'restaurant', label: 'Restaurant', icon: 'utensils', color: 5, group: 'Freizeit' },
  { value: 'ferien', label: 'Ferien', icon: 'plane', color: 5, group: 'Freizeit' },
  { value: 'buecher', label: 'Bücher', icon: 'book', color: 7, group: 'Freizeit' },
  { value: 'krankenkasse', label: 'Krankenkasse', icon: 'shield', color: 8, group: 'Gesundheit & Finanzen' },
  { value: 'sparen', label: 'Sparen', icon: 'piggy', color: 4, group: 'Gesundheit & Finanzen' },
  { value: 'steuern', label: 'Steuern', icon: 'landmark', color: 7, group: 'Gesundheit & Finanzen' },
];

const ACCOUNTS = [
  { value: 'privat', label: 'Privatkonto', subtitle: 'CH93 •••• 4521', end: '4’812.30', lead: <IconChip icon="wallet" color={2} size="sm" /> },
  { value: 'gemeinsam', label: 'Gemeinschaftskonto', subtitle: 'CH71 •••• 0917', end: '2’106.85', lead: <IconChip icon="users" color={5} size="sm" /> },
  { value: 'karte', label: 'Kreditkarte', subtitle: 'Visa •••• 7712', end: '−384.20', lead: <IconChip icon="card" color={7} size="sm" /> },
];

const OPTIONS = [
  { value: 'beleg', label: 'Beleg aufbewahren', subtitle: '10 Jahre, für die Steuer' },
  { value: 'teilen', label: 'Mit Partner teilen', subtitle: 'Nur mit dem Gemeinschaftskonto' },
  { value: 'steuer', label: 'Steuerlich absetzbar' },
];

/** Today in the lab's tests: the clock is the page's (tests may set it). */
function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const START = {
  betrag: -84.6 as number | null,
  waehrung: 'CHF',
  datum: '2026-12-06' as string | null,
  zeitraum: null as DateRangeValue | null,
  geburtstag: null as string | null,
  kategorie: null as string | null,
  konto: 'privat' as string | null,
  optionen: ['beleg'] as string[],
  vollstaendig: false,
  rueck: null as number | null,
};
type Values = typeof START;

const schema = z.object({
  betrag: z.number({ error: 'Bitte einen Betrag eingeben.' }).refine((v) => v !== 0, 'Der Betrag darf nicht 0 sein.'),
  datum: z.string({ error: 'Bitte ein Datum wählen.' }),
  zeitraum: z.object({ start: z.string(), end: z.string() }, { error: 'Bitte den Zeitraum wählen.' }),
  kategorie: z.string({ error: 'Bitte eine Kategorie wählen.' }),
  konto: z.string({ error: 'Bitte ein Konto wählen.' }),
  optionen: z.array(z.string()),
  vollstaendig: z.literal(true, { error: 'Bitte bestätigen, dass der Beleg vollständig ist.' }),
}).superRefine((v, ctx) => {
  if (v.optionen.includes('teilen') && v.konto !== 'gemeinsam') ctx.addIssue({ code: 'custom', path: ['optionen'], message: 'Teilen geht nur mit dem Gemeinschaftskonto.' });
});

export function ControlsScreen() {
  const [v, setV] = useState<Values>(START);
  // the same pickers inside a Sheet (a modal <dialog>): their popovers must open above it
  const [inSheet, setInSheet] = useState(false);
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [sheetCat, setSheetCat] = useState<string | null>(null);
  const set = <K extends keyof Values>(k: K) => (x: Values[K]) => setV((old) => ({ ...old, [k]: x }));
  const today = isoToday();
  const save = () => {
    const cat = CATEGORIES.find((c) => c.value === v.kategorie)?.label ?? '';
    toast(`Buchung gespeichert ${formatAmount(v.betrag ?? 0)} ${v.waehrung} · ${cat}`, { tone: 'success' });
  };
  return (
    <div className="ds-form-col">
      <Form
        aria-label="Buchung"
        validate={() => formErrors(schema.safeParse(v).error?.issues)}
        onInvalid={(n) => toast(n === 1 ? 'Ein Feld braucht noch eine Angabe.' : `${n} Felder brauchen noch eine Angabe.`, { tone: 'error' })}
        onSubmit={save}>
        <AmountField large label="Betrag" name="betrag" signed value={v.betrag} onChange={set('betrag')}
          currency={v.waehrung} currencies={['CHF', 'EUR']} onCurrencyChange={set('waehrung')} help="Komma oder Punkt, z. B. 1234,50" />
        <SectionHead title="Wann" />
        <FieldRow>
          <DatePicker label="Datum" name="datum" value={v.datum} onChange={set('datum')} max={today} quick={['today', 'yesterday', 'monthEnd']} />
          <DateRangePicker label="Zeitraum" name="zeitraum" startName="von" endName="bis" value={v.zeitraum} onChange={set('zeitraum')} help="Für welche Zeit die Buchung gilt" />
        </FieldRow>
        <FieldRow>
          <ComboField label="Kategorie" name="kategorie" options={CATEGORIES} value={v.kategorie} onChange={set('kategorie')} placeholder="Kategorie wählen" />
          <DateField label="Geburtstag" name="geburtstag" value={v.geburtstag} onChange={set('geburtstag')} max={today} help="Optional, ohne Kalender" />
        </FieldRow>
        <RadioGroupField label="Konto" name="konto" options={ACCOUNTS} value={v.konto} onChange={set('konto')} />
        <CheckboxGroupField label="Optionen" name="optionen" options={OPTIONS} value={v.optionen} onChange={set('optionen')} />
        <CheckboxField label="Beleg ist vollständig" subtitle="Betrag, Datum und Händler sind lesbar" name="vollstaendig" checked={v.vollstaendig} onChange={set('vollstaendig')} />
        <AmountField label="Rückerstattung" name="rueck" value={v.rueck} onChange={set('rueck')} currency="CHF" help="Ohne Vorzeichen, mit Einheit" />
        <ButtonRow>
          <Button variant="secondary" type="reset" onClick={() => setV(START)}>Zurücksetzen</Button>
          <Button variant="primary" type="submit">Speichern</Button>
        </ButtonRow>
      </Form>
      <Button variant="secondary" onClick={() => setInSheet(true)}>Im Sheet</Button>
      <Sheet open={inSheet} onClose={() => setInSheet(false)} title="Im Sheet" closeLabel="Schliessen">
        <DatePicker label="Datum im Sheet" value={sheetDate} onChange={setSheetDate} />
        <ComboField label="Kategorie im Sheet" options={CATEGORIES} value={sheetCat} onChange={setSheetCat} placeholder="Kategorie wählen" />
      </Sheet>
    </div>
  );
}
