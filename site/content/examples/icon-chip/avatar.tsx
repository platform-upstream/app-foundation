// title: Avatar and initials
// description: Avatar is the signed-in person (photo or initials, large in the profile); Initials is a person in a list, neutral or in the colour of the name.
import { Avatar, Initials, nameColor } from '@ds/Design';

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" fill-opacity="0.12"/><circle cx="36" cy="28" r="13" fill-opacity="0.35"/><path d="M10 72c3-16 13-24 26-24s23 8 26 24z" fill-opacity="0.35"/></svg>')}`;

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Avatar name="Anna Muster" />
      <Avatar name="Anna Muster" photo={PHOTO} />
      <Avatar name="Anna Muster" large />
      <Avatar name="Anna Muster" photo={PHOTO} large />
      <Initials name="Ben Beispiel" />
      <Initials name="Anna Muster" color={nameColor('Anna Muster')} />
      <Initials name="Cleo Muster" color={nameColor('Cleo Muster')} />
    </div>
  );
}
