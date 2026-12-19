// "Anatomy and tokens" of a component page (content/anatomy.yaml): per marked part, the tokens the
// module's CSS reads for that element. The CSS is read plainly: every innermost rule whose
// selector is the part's class alone (no modifier class, no ancestor; states like :hover, [data-x]
// and :focus-visible count) gives its declarations; each var(--ds-*) in a value is one entry.

/** Rules of a style sheet: [{ selectors: string[], decls: [[prop, value]] }] (innermost blocks). */
export function readRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    if (selectors.some((s) => s.startsWith('@'))) continue;
    const decls = m[2].split(';').map((d) => d.trim()).filter((d) => d.includes(':')).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
    rules.push({ selectors, decls });
  }
  return rules;
}

/** The last compound selector of a selector, without pseudo classes and attribute parts. */
const lastCompound = (sel) => sel.split(/[\s>+~]+/).filter(Boolean).at(-1)?.replace(/\[[^\]]*\]/g, '').replace(/::?[a-z-]+(\([^)]*\))?/g, '') ?? '';

/** [{ prop, token }] the rules of `cls` read, in order, each pair once. */
export function tokensOfClass(rules, cls) {
  const out = [];
  const seen = new Set();
  for (const r of rules) {
    // The element itself (and its states), not the element inside another component
    if (!r.selectors.some((s) => s.split(/[\s>+~]+/).filter(Boolean).length === 1 && lastCompound(s) === `.${cls}`)) continue;
    for (const [prop, value] of r.decls) {
      if (prop.startsWith('--')) continue;
      for (const [, token] of value.matchAll(/var\((--ds-[\w-]+)/g)) {
        const key = `${prop} ${token}`;
        if (!seen.has(key)) { seen.add(key); out.push({ prop, token }); }
      }
    }
  }
  return out;
}
