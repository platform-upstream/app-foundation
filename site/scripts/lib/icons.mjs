// The icon set (design-icons.ts) with search words: the name's own words (camelCase split) plus
// English and German keywords from content/icon-keywords.yaml. A keyword for a name the set does
// not have fails the generator (the list never drifts from the source).
import { readFileSync, existsSync } from 'node:fs';
import YAML from 'yaml';

export function readIcons(iconsTs, keywordsFile, categoriesFile) {
  const block = /export const ICONS = \{([\s\S]*?)\n\} as const;/.exec(iconsTs);
  if (!block) throw new Error('icons: ICONS map not found');
  const icons = [];
  for (const m of block[1].matchAll(/^\s{2}(\w+): '((?:[^'\\]|\\.)*)',?$/gm)) {
    icons.push({ name: m[1], svg: m[2] });
  }
  const extra = existsSync(keywordsFile) ? YAML.parse(readFileSync(keywordsFile, 'utf8')) ?? {} : {};
  const names = new Set(icons.map((i) => i.name));
  for (const k of Object.keys(extra)) if (!names.has(k)) throw new Error(`icon-keywords.yaml: no icon named ${k}`);
  // Categories (content/icon-categories.yaml): each icon in exactly one, no unknown names
  const cats = categoriesFile && existsSync(categoriesFile) ? YAML.parse(readFileSync(categoriesFile, 'utf8')) ?? {} : null;
  const categoryOf = new Map();
  if (cats) {
    for (const [cat, list] of Object.entries(cats)) for (const n of list) {
      if (!names.has(n)) throw new Error(`icon-categories.yaml: no icon named ${n}`);
      if (categoryOf.has(n)) throw new Error(`icon-categories.yaml: ${n} is in ${categoryOf.get(n)} and ${cat}`);
      categoryOf.set(n, cat);
    }
    const missing = icons.filter((i) => !categoryOf.has(i.name)).map((i) => i.name);
    if (missing.length) throw new Error(`icon-categories.yaml: no category for ${missing.join(', ')}`);
  }
  return icons.map((i) => {
    const own = i.name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(' ');
    const kw = extra[i.name] ?? {};
    return { name: i.name, keywords: { en: [...new Set([...own, ...(kw.en ?? [])])], de: kw.de ?? [] }, svg: i.svg };
  }).map((i) => ({ name: i.name, ...(categoryOf.has(i.name) ? { category: categoryOf.get(i.name) } : {}), keywords: [...i.keywords.en, ...i.keywords.de], en: i.keywords.en, de: i.keywords.de, svg: i.svg }));
}

/** The icons in the categories file's order (curated: related glyphs side by side), for the browser. */
export function byCategory(icons, categoriesFile) {
  const rank = Object.values(YAML.parse(readFileSync(categoriesFile, 'utf8')) ?? {}).flat();
  return [...icons].sort((a, b) => rank.indexOf(a.name) - rank.indexOf(b.name));
}
