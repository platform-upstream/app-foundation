// Text from the TypeScript doc comments and the example headers with its `code` spans as code
// (the same chips as in the page body), nothing else of Markdown.
import { Fragment } from 'react';

export function Inline({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{breakable(p)}</code> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** Inline code never breaks inside a name: the pieces between spaces stay whole, and long pieces
 *  wrap only after a slash, dot, comma, pipe or tag end (the same as codePieces in gen.mjs). */
export function breakable(code: string) {
  return code.split(/( +)/).map((word, w) => (/^ +$/.test(word) || !word ? word : (
    <Fragment key={w}>{word.split(/(?<=[/,|>])(?=[A-Za-z_<{@.])/).map((part, i) => <Fragment key={i}>{i ? <wbr /> : null}<span className="docs-nw">{part}</span></Fragment>)}</Fragment>
  )));
}
