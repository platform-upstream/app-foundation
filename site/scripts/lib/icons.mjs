// The icon set (design-icons.ts) with search words: the name's own words (camelCase split) plus
// English and German keywords from content/icon-keywords.yaml. A keyword for a name the set does
// not have fails the generator (the list never drifts from the source).
import { readFileSync, existsSync } from 'node:fs';
import YAML from 'yaml';

export function readIcons(iconsTs, keywordsFile) {
  const block = /export const ICONS = \{([\s\S]*?)\n\} as const;/.exec(iconsTs);
  if (!block) throw new Error('icons: ICONS map not found');
  const icons = [];
  for (const m of block[1].matchAll(/^\s{2}(\w+): '((?:[^'\\]|\\.)*)',?$/gm)) {
    icons.push({ name: m[1], svg: m[2] });
  }
  const extra = existsSync(keywordsFile) ? YAML.parse(readFileSync(keywordsFile, 'utf8')) ?? {} : {};
  const names = new Set(icons.map((i) => i.name));
  for (const k of Object.keys(extra)) if (!names.has(k)) throw new Error(`icon-keywords.yaml: no icon named ${k}`);
  return icons.map((i) => {
    const own = i.name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(' ');
    const kw = extra[i.name] ?? {};
    return { name: i.name, keywords: { en: [...new Set([...own, ...(kw.en ?? [])])], de: kw.de ?? [] }, svg: i.svg };
  }).map((i) => ({ name: i.name, keywords: [...i.keywords.en, ...i.keywords.de], en: i.keywords.en, de: i.keywords.de, svg: i.svg }));
}
