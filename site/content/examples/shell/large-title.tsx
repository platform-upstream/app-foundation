// title: LargeTitle with logo, count and head buttons
// description: The page's h1 with the app's Logo before it (hidden beside a sidebar) and round HeadButtons at the end. lead explains the page on a reading measure.
import { Avatar, Icon } from '@ds/Design';
import { HeadButton, LargeTitle, Logo } from '@ds/DesignShell';

export default function Example() {
  return (
    <LargeTitle title="Eingang" count={12}
      logo={<Logo><Icon name="inbox" /></Logo>}
      lead="Neue Dokumente, bevor sie in einer Mappe liegen."
      actions={(
        <>
          <HeadButton label="Suchen" icon="search" />
          <HeadButton label="Profil und Mehr"><Avatar name="Anna Muster" /></HeadButton>
        </>
      )} />
  );
}
