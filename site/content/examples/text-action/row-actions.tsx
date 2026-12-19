// title: Action line under a row
// description: Row actions take inline text actions; the second one is muted.
import { Amount, Group, Row, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <Group>
      <Row
        title="Stromrechnung"
        subtitle="fällig in 3 Tagen"
        value={<Amount value={-142.3} unit="CHF" />}
        actions={<><TextAction inline onClick={() => toast('Als bezahlt markiert')}>Bezahlt</TextAction><TextAction inline muted onClick={() => toast('Verschoben')}>Später</TextAction></>}
      />
    </Group>
  );
}
