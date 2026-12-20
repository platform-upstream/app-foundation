// title: Tones
// description: neutral and accent inform, warning and positive report a state, negative is an alert (role alert). The icon follows the tone unless icon is given; action puts one TextAction at the end.
// cap: none
import { Banner, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner>Die Daten stammen vom 12. März, 08:14.</Banner>
      <Banner tone="accent">Neue Kategorien für Energie sind da.</Banner>
      <Banner tone="positive">Alle Belege für Projekt Nord sind abgelegt.</Banner>
      <Banner tone="warning">Offline. Änderungen werden gesendet, sobald die Verbindung zurück ist.</Banner>
      <Banner tone="negative" action={<TextAction onClick={() => toast('Verbinden')}>Verbinden</TextAction>}>Das Konto Acme ist nicht mehr verbunden.</Banner>
    </div>
  );
}
