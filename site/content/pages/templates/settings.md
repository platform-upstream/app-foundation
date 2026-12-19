---
title: Settings
summary: "A settings page in the shell: groups in a fixed order, changes that take effect at once, the destructive action alone at the end and asked first."
blurb: Groups of settings that apply at once.
order: 5
related: [patterns/settings, components/settings, patterns/confirm]
---

<!-- screen: templates/settings -->

## What it shows

- `SettingsPage`, `SettingsGroup` and `SettingRow` (segment, switch, choice, link); a dependent row appears under the switch that enables it.
- No Save button: every change applies at once.
- `Alle Daten löschen` as a quiet danger button at the end; the `Sheet` names what is lost and the filled danger button repeats the verb.

## Adapt it

Order the groups as the pattern says (look, the app's own topics, connections, account). Put nothing destructive inside a group.
