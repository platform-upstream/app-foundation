// title: While /version loads
// description: The line keeps its height and place (the name and a skeleton), so the rows above it never move; once the answer is there the versions take the skeleton's place. On an error the line shows the name alone and the sheet says the version cannot be reached.
// layout: open
import { AppInfo } from '@ds/DesignAppInfo';

export default function Example() {
  return (
    <div className="ds-stack">
      <AppInfo name="Paper" info={null} updateAvailable={false} />
      <AppInfo name="Paper" updateAvailable={false} info={{ version: '1.58.0', commit: '4f2c9e1b7d3a', foundation: 'v1.45.0', go: 'go1.27.4', built: '', started: '', platform: '', repo: '', whatsNew: '', facts: [] }} />
    </div>
  );
}
