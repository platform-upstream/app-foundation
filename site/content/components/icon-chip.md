---
title: Icon chip and leads
group: Marks
summary: "The mark in a row's lead column: icon chip, logo, initials, avatar, date leaf or page preview."
blurb: The mark in a row's lead column.
components: [IconChip, LogoTile, Initials, Avatar, CalendarLead, PageLead, LogoLead]
classes: [.ds-ichip, .ds-ichip--sm, .ds-ichip--md, .ds-ichip--lg, .ds-ichip--round, .ds-ichip--outline, .ds-ichip--logo, .ds-initials, .ds-avatar, .ds-avatar--lg, .ds-datelead, .ds-pagelead, .ds-logolead]
related: [components/list, components/icon, foundations/colour, components/hero, components/media]
---

A row's lead tells at a glance what kind of entry it is. `IconChip` is a filled tile with an icon
(or a short text) in a data colour, or with `soft` the colour thin and the icon in its dark tone; the other leads are drawn for one kind of thing: `LogoTile`
and `LogoLead` for third-party logos, `Initials` for a person, `CalendarLead` for a date,
`PageLead` for a document. `Avatar` is the signed-in person in the header and profile.

<!-- example: icon-chip/leads -->

## When to use

- A category or kind (Lebensmittel, Wohnen, Rechnung): `IconChip icon color`; one colour slot per category, kept across the app.
- Many tiles under each other (tasks, mails, an agenda): `IconChip soft`, so the titles lead and the colours only sort.
- A planned entry that is not there yet: `IconChip outline`.
- An app icon or a site's icon (from an icon route): `LogoTile src fill` for an app icon, without `fill` for a site's icon on white; `fallback` for a missing or failing picture.
- A bank's or shop's logo of any shape: `LogoLead src` (one optical size for wide, tall and square logos).
- A person or an organisation without a logo: `Initials name`; neutral by default, `color={nameColor(name)}` where people are told apart by it (mail, chat).
- An appointment or due date: `CalendarLead month day label`.
- A document: `PageLead` (drawn lines) or `PageLead src` with its thumbnail.
- The signed-in person: `Avatar name photo` (`large` in the profile, `color` for the person's own colour).

## When not to use

- An icon beside words in a button, a status or a head: the component's own `icon` prop.
- A small count on an icon: `Badge`.
- A picture people recognise the entry by (a cover, a poster): `MediaTile`.
- A state (paid, overdue): `Status` or `Stamp`, not a coloured chip.

<!-- example: icon-chip/chips -->

<!-- example: icon-chip/soft -->

<!-- example: icon-chip/avatar -->

## Rules

- MUST `icon-chip.filled` Chips are filled; `outline` only for something planned, not yet there.
- MUST `icon-chip.one-kind` One kind of lead per list: all chips, all logos or all initials; a missing logo falls back with `LogoTile fallback` in the same size.
- SHOULD `icon-chip.one-weight` Filled or soft for a whole list, never both in one.
- MUST `icon-chip.label` A lead that carries meaning not in the row's words (a date leaf, a planned outline) gets a `label`; otherwise it stays decorative.
- SHOULD `icon-chip.colour-slot` Colour by meaning: a data slot (`color={1…8}`) per category, `accent` for the app's own, `neutral` for a calm brand or unsorted entries; never a raw colour (`fill` takes a token).
- SHOULD `icon-chip.logo-tile` Third-party logos go through `LogoTile` or `LogoLead`, never as an `<img>` in an own frame: the tile judges the ring and keeps one size and corner.
- SHOULD `icon-chip.size` Leave `size` out in rows (the lead column fits it); `md` (40) where a brand sets large chips, `sm` in a hero's over-line.
- SHOULD `icon-chip.name-colour` A person's colour comes from `nameColor(name)`, so it is the same in every list and app; no app picks one by position.
- NEVER `icon-chip.text-long` No more than two characters in `text` (initials, a number).

## Do and don't

::: do icon-chip/do-filled
Filled chips for what is there; one outline marks the planned entry.
:::

::: dont icon-chip/dont-outline-all
All chips as outlines: the planned entry no longer stands out and the list looks unfinished.
:::

## Accessibility

- `IconChip`, `Initials` and `Avatar` are `aria-hidden` by default; the row's title names the entry. `IconChip label` makes it `role="img"` with that name.
- `IconChip text` and `Avatar` initials are drawn as generated content, so they do not change the name of the link or button around them.
- `CalendarLead` and `PageLead` with `label` are `role="img"`; give the date leaf its date in words ("22. November").
- `LogoLead alt` is empty by default: the row's title names the bank or shop.
- `LogoTile` keeps its final size while loading (skeleton tone), so nothing shifts when the picture comes.

## Content

- `CalendarLead month`: a three-letter month ("Nov", "Dez"); `day` the number without a point.
- `Initials name`: the full name; the module takes the first letters of the first and last word ("Anna Muster" → "AM").
- `label` on a lead: the fact in words, not the picture ("geplant", not "gestrichelter Kreis").
