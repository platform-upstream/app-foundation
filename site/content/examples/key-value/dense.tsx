// title: Dense facts in a panel
// description: dense rows are 44 high with a 14 label, for a narrow column or a panel beside a stage.
import { KeyValue } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-pane">
      <KeyValue
        dense
        label="Stromkreis"
        items={[
          { label: 'Stromkreis', value: 'F12' },
          { label: 'Kabel', value: 'NYM 3×1.5' },
          { label: 'Raum', value: 'Küche Ost' },
          { label: 'Gerät', value: 'Kühlschrank' },
        ]}
      />
    </div>
  );
}
