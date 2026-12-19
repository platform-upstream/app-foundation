# Navigation

> A docked tab bar of up to four or five destinations plus More on phones, a sidebar from 900, a page head with title and actions, and Back that restores the place.

Source: https://platform-upstream.github.io/app-foundation/patterns/navigation/

The shell stays put while pages change: top bar, tab bar or sidebar never fade or move with the
content. Which nav shows depends only on the width, the same for every brand: tab bar below 900,
sidebar (or a top bar, `--brand-nav: top`) from 900.

## Tab bar (phone and tablet)

- Up to four or five main destinations, each with an icon and a short label, plus "Mehr" for
  the rest (`TabBar more` opens a `MoreSheet`). A page under More marks More as active.
- Docked by default: opaque, full width, a hairline on top, 56 px plus the home indicator. The
  chosen tab has a mark on top that slides to the next tab and a bold label that moves nothing.
- One main action may be an accent tab (`TabItem.accent`, Paper's "Scannen").
- A badge at a tab: a dot for "new here" in the app colour (`badge.dot`, tone `accent` by
  default), a count as a red pill; `tone: 'danger'` makes a dot red for an error or a warning,
  `tone: 'accent'` a count in the app colour. A count inside the icon (`iconCount`) is a neutral pill.
- A tap on the active tab goes back to the list's root or scrolls to the top (`onReselect`).

## Sidebar (from 900)

- Every destination is an entry; no More button. Logo and main action on top, the person's row at
  the bottom, only the sections between them scroll.
- Entries carry a `count` (a pill) or a `dot` for "look here"; never a red count in the sidebar.
- Wide enough for every entry: a name never ends in an ellipsis.

## Page head

- Phone: the large title at the top, collapsing into the top bar's band when the page scrolls;
  round head buttons at the right. The title is a noun, with the count or total beside it.
- Desktop: the title in a 56 px head, actions on the right as text buttons of one kind, at the
  default control height.
- Pages that draw their own title use `PageHead` inside a `PageProvider`, with `PageTopBar` in the
  shell's top bar slot.

## Back

- A detail page shows Back in the top bar; on a desktop the back button starts on the content
  edge. Back and the browser's Back restore the list's scroll position.
- The logo is decoration, not a link; the way home is the first tab or sidebar entry.

## Views inside a page

**Example: Views inside a page.** Tabs switch at once and start no page transition; the head and the search stay.

```tsx
import { useState } from 'react';
import { Tabs } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('offen');
  return (
    <Tabs
      label="Ansicht"
      value={view}
      onChange={setView}
      items={[
        { id: 'offen', label: 'Offen', count: 4 },
        { id: 'erledigt', label: 'Erledigt', count: 12 },
        { id: 'alle', label: 'Alle' },
      ]}
    />
  );
}
```

`Tabs`, `Segment`, `ViewSwitch` and chips switch views inside a page at once and start no page
transition: the head, the segment and the search stay. Tabs whose items all carry `href` render
links (`aria-current="page"`) for views that are routes.

## Rules

- MUST `navigation.tab-count` Put at most five destinations in the tab bar (four plus More, or five without); the rest goes into More.
- MUST `navigation.sidebar-900` Switch between tab bar and sidebar at 900 only; app code that means "has a sidebar" uses 900 or `useBreakpoint()`.
- MUST `navigation.back-restores` Restore the scroll position on Back.
- MUST `navigation.shell-stays` Keep the shell (top bar, tab bar, sidebar) painted and still during page changes.
- SHOULD `navigation.in-page` Switch views inside a page with `Tabs`, `Segment` or `ViewSwitch`, instantly, without a page transition.
- NEVER `navigation.no-fixed-nav` No own `position: fixed` nav bars or floating buttons over the content.
- NEVER `navigation.no-hamburger` No hamburger menu for the main destinations on a phone.

## Related

- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Tabs](https://platform-upstream.github.io/app-foundation/components/tabs.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
- [Motion](https://platform-upstream.github.io/app-foundation/foundations/motion.md)
