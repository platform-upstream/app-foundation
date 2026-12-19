---
title: Icon
group: Marks
summary: A stroke icon by name from design-icons.ts (or a glyph the app registered), sized and coloured by the slot it stands in.
components: [Icon]
classes: [.ds-i]
related: [foundations/icons, components/icon-chip, components/icon-button, components/button]
---

`Icon` draws one glyph of the module's line set (Lucide, `design-icons.ts`) as an inline SVG. Most
of the time you do not render it yourself: every `icon` prop (Button, Row lead via IconChip,
Status, SectionHead, tabs, sidebar) takes the name and renders it. The full set with keywords is
on the Icons page under Foundations.

<!-- example: icon/basic -->

## When to use

- An icon in an own slot of the app's markup, next to words: `<Icon name="calendar" />`.
- An icon that carries meaning on its own (no words beside it): `<Icon name="alert" label="Warnung" />`.
- A glyph the set lacks: `registerIcons({ name: '<svg inner markup>' })` once at start, then use the name like a built-in one.
- An app's own icon component: pass the element (`icon={<MyIcon className="ds-i" />}`) to any `icon` prop.

## When not to use

- An icon in a coloured tile (a row lead, a category): `IconChip`.
- A button with only an icon: `IconButton` with a `label`.
- A logo of a bank, a shop or an app: `LogoTile` or `LogoLead`.
- A picture or illustration: an `<img>`; icons are line drawings at text size.

<!-- example: icon/register -->

<!-- example: icon/element -->

## Rules

- MUST `icon.known-names` Use only names of `design-icons.ts` (`icon="plus"`); an own glyph goes in with `registerIcons`. The lint rule `icon-name` fails on an unknown name, and the icon renders empty.
- MUST `icon.label-alone` An icon that is the only carrier of meaning has a `label`; an icon beside words has none (it stays `aria-hidden`).
- MUST `icon.static-markup` Glyph markup comes from the app's code, never from data or a server response: `Icon` sets it as inner HTML.
- SHOULD `icon.ds-i` An own icon component takes `className="ds-i"`, so every slot sizes and strokes it like the module's glyphs, without own CSS.
- SHOULD `icon.one-meaning` One meaning, one glyph across the app (`receipt` for bills everywhere).
- NEVER `icon.own-size` No own size, stroke width or colour on an icon: the slot decides (`.ds-i` and the component around it).
- NEVER `icon.string-element` No string other than a name in an `icon` prop: a string is read as a name, so text or emoji renders nothing.

## Do and don't

::: do icon/do-known-name
`calendar` is in the set: the button shows its glyph.
:::

::: dont icon/dont-unknown-name
`calender` is a typo: the slot stays empty (and the console warns in development).
:::

## Accessibility

- Without `label` the SVG is `aria-hidden` and not focusable: decoration next to words.
- With `label` it is `role="img"` with that name.
- An icon never is the only way to tell a state: a `Status` has words, a warning a text.

## Content

- `label`: what the icon means here, in the app's language, a noun or short phrase ("Warnung", "Wiederkehrend"); not the glyph's name ("Dreieck").
- Glyph names in code are the set's names in English (`calendar`, `receipt`); look them up in the icon browser.
