---
title: Settings page
summary: All settings on one page of groups and rows; every change takes effect and is saved at once, without Save; a destructive action stands alone at the end and asks first.
blurb: Every change saved at once, no Save.
order: 10
related: [components/settings, patterns/confirm, patterns/onboarding, components/sheet]
---

Settings are the one page where a person changes how the app behaves. It reads like iOS
settings: groups of rows under section heads, one column at the form width, built from
`SettingsPage`, `SettingsGroup` and `SettingRow` (Components, Settings).

<!-- example: patterns-settings/page -->

## Order

1. The person: photo, name, account (from the profile module).
2. "Allgemein": language, appearance.
3. The app's own switches and choices, grouped by topic ("Rechnungen", "Erinnerungen").
4. Connections: banks, mail, imports, each a `link` row with its state ("verbunden").
5. Pages below: data, export, help.
6. Last, apart: the destructive action ("Alle Daten löschen", "Konto trennen").

## Changes take effect at once

- A switch, segment or choice applies on the tap and saves in the background, like a toggle in a
  list (Patterns, Loading, Optimistic changes). No Save, no Cancel, no "Änderungen verwerfen".
- A failed save turns the row back and reports with an error toast.
- A setting that depends on another shows only while that one is on; it appears under it, never
  above, so nothing above the tapped row moves.
- A setting that needs a permission asks for it when it is switched on (Patterns, Onboarding).

::: do patterns-settings/do-at-once
The switch is the change; it is saved as it flips.
:::

::: dont patterns-settings/dont-save
A Save button under switches: a changed switch looks done but is lost when the person leaves.
:::

## Destructive at the end

The action that deletes or disconnects stands alone under the last group, as a `danger-quiet`
button, never as a row between other settings. It asks once in a sheet, because it cannot be
undone (Patterns, Confirming).

## Rules

- MUST `settings-page.at-once` Apply and save every change on the tap; no Save, Cancel or discard on the settings page.
- MUST `settings-page.roll-back` Turn a setting back and report with an error toast when its save fails.
- MUST `settings-page.destructive-last` Put a destructive action alone at the end of the page as a `danger-quiet` button that confirms in a sheet.
- SHOULD `settings-page.dependent-below` Show a dependent setting only while its parent is on, directly under it.
- NEVER `settings-page.no-danger-row` No destructive action as a row among ordinary settings.
