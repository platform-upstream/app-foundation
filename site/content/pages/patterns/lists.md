---
title: Lists
summary: Section heads with their box of rows, one text edge and one amount edge, tasks and options as rows, and lists that keep their place while people act on them.
blurb: Boxes of rows with one amount edge.
order: 2
related: [components/list, components/section-head, components/table, components/search, components/chips, patterns/empty-states]
---

Most screens are lists: a `SectionHead` names a box, a `Group` holds the rows. The box is white
on the tinted page with a hairline; nothing in a group is a card again.

<!-- example: patterns-lists/group -->

## A row

- Title in the first line, a grey second line (`subtitle`) for what tells entries apart: a
  date, a category, a state. Show a display name, never raw text or an id.
- The lead (icon chip, logo, initials) is the same kind for every row of a group, so the text
  starts on one edge.
- Figures end on the amount edge: `value` with an `Amount`, `meta` for a date. Show a currency
  only where it differs from the app's.
- A chevron only where the row opens more of the same (`more`, `chevron`); a plain row with
  `href` opens its detail without one.
- Wrap before cutting: titles wrap to two lines, below 360 px to three.

## Heads and counts

`SectionHead` carries the count (`count`), a sum (`total`, on the amount edge) and at most one
compact action. An action that does not fit goes into the group's `foot`. The title is a noun:
"Offene Rechnungen", "Belege Dezember".

## Tasks, options, choices

<!-- example: patterns-lists/tasks -->

- `Row check`: a task, struck through when done.
- `Row toggle`: an option that is on or off.
- `Group choice` with `Row option`: one of several (a radio group).
- `Row select`: a pick in a multiple choice.
- `Row swipe`: actions behind the row as in Mail (`start`, `end`); a full swipe runs the first.

Marking, completing, filtering and row actions keep the scroll position (±2 px): nothing above
the row changes height, a done task stays in place until the list is reloaded or the person
leaves. Back restores the position.

## Long lists and tables

- From 50 rows use `Group long`: rows off screen are skipped until they come near; the first
  screen is drawn at once.
- Search and chips above the list filter in place; they start no page transition. A sticky
  search sits at `--ds-sticky-top`.
- From three comparable columns beside the sidebar, a list becomes a `Table`; one presentation per
  page (a month as a table shows its older months as tables too).
- Months and days as `MonthHead` and `DayHead` with their sums.

## Rules

- MUST `lists.head-and-box` Give each list a `SectionHead` and a `Group`; the head sits about 8 above its box.
- MUST `lists.one-edge` Keep one lead kind per group, so every row shares one text edge, and end figures on the amount edge.
- MUST `lists.keep-place` Keep the scroll position when marking, completing, filtering or acting on a row; nothing above it changes height.
- SHOULD `lists.second-line` Put what tells rows apart in the grey second line, not in the title.
- SHOULD `lists.long` Use `Group long` from 50 rows.
- NEVER `lists.no-card-rows` No rows as separate cards with gaps between them; rows share one box.
- NEVER `lists.no-chevron-everywhere` No chevron on every row; only where the row opens more of the same.
