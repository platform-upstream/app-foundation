# All templates

> Whole screens built only from the kit, live at phone and desktop width, to copy as a start: overview, list, list and detail, form, settings, first start.

Source: https://platform-upstream.github.io/app-foundation/templates/overview/

A template is a whole screen of a made-up household app: the shell (sidebar from 900 px, tab bar
below), the page head and the content, written only with the module's components and tokens.
Each page shows it live in a phone and a desktop frame (both follow the brand and the light or
dark switch of this site) and its code. Copy the code, then replace the data and destinations.

Agents get the same code from each page's `.md` twin or with the MCP tool `get_template`
(`get_template` without a name lists them).

| Template | Start from it for |
|---|---|
| [Overview](https://platform-upstream.github.io/app-foundation/templates/overview-page.md) | a start page: the figures that need attention, then the latest entries |
| [List](https://platform-upstream.github.io/app-foundation/templates/list.md) | a list with search and filters, grouped by month |
| [List and detail](https://platform-upstream.github.io/app-foundation/templates/list-detail.md) | a list whose entries open a detail, beside it from 1024 px |
| [Form](https://platform-upstream.github.io/app-foundation/templates/form.md) | entering a new entry: amount, date, choice, note |
| [Settings](https://platform-upstream.github.io/app-foundation/templates/settings.md) | a settings page with switches that take effect at once |
| [First start](https://platform-upstream.github.io/app-foundation/templates/first-start.md) | the empty page a new person sees, with one action |

Each template follows the rules of its [pattern](https://platform-upstream.github.io/app-foundation/patterns/overview.md): one filled button per
region, fields side by side only in a `FieldRow`, amounts with `NumberField` and `Amount`, German
text, de-CH numbers. The phone frame is 390 × 780, the desktop frame 1440 × 900.

## Related

- [By task](https://platform-upstream.github.io/app-foundation/patterns/overview.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Apps](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)
