---
title: All templates
summary: "Whole screens built only from the kit, live at phone and desktop width, to copy as a start: overview, list, list and detail, form, settings, first start."
blurb: Whole screens to copy as a start.
order: 0
related: [patterns/overview, components/shell, getting-started/apps]
---

A template is a whole screen of a made-up household app: the shell (sidebar from 900 px, tab bar
below), the page head and the content, written only with the module's components and tokens.
Each page shows it live in a phone and a desktop frame (both follow the brand and the light or
dark switch of this site) and its code. Copy the code, then replace the data and destinations.

Agents get the same code from each page's `.md` twin or with the MCP tool `get_template`
(`get_template` without a name lists them).

| Template | Start from it for |
|---|---|
| [Overview](../overview-page/) | a start page: the figures that need attention, then the latest entries |
| [List](../list/) | a list with search and filters, grouped by month |
| [List and detail](../list-detail/) | a list whose entries open a detail, beside it from 1024 px |
| [Form](../form/) | entering a new entry: amount, date, choice, note |
| [Settings](../settings/) | a settings page with switches that take effect at once |
| [First start](../first-start/) | the empty page a new person sees, with one action |

Each template follows the rules of its [pattern](../../patterns/overview/): one filled button per
region, fields side by side only in a `FieldRow`, amounts with `NumberField` and `Amount`, German
text, de-CH numbers. The phone frame is 390 × 780, the desktop frame 1440 × 900.
