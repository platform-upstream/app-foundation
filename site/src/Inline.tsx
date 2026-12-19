// Text from the TypeScript doc comments and the example headers with its `code` spans as code
// (the same chips as in the page body), nothing else of Markdown.
import { Fragment } from 'react';

export function Inline({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{breakable(p)}</code> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** Inline code up to 28 characters never breaks; longer code keeps the pieces between spaces whole, and they
 *  wrap only after a slash, dot, comma, pipe or tag end; a piece still over 28 characters (a hash) scrolls
 *  sideways (the same as codePieces in gen.mjs). */
export function breakable(code: string) {
  if (code.length <= 28) return <span className="docs-nw">{code}</span>;
  return code.split(/( +)/).map((word, w) => (/^ +$/.test(word) || !word ? word : (
    <Fragment key={w}>{word.split(word.length > 28 ? /(?<=[/,|>.=-])(?=[A-Za-z_<{@"'])|(?<=[a-z])(?=<[A-Z])/ : /(?<=[/,|>])(?=[A-Za-z_<{@."'])/).map((part, i) => <Fragment key={i}>{i ? <wbr /> : null}<span className={part.length > 28 ? 'docs-any' : 'docs-nw'}>{part}</span></Fragment>)}</Fragment>
  )));
}
