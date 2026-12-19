// Text from the TypeScript doc comments and the example headers with its `code` spans as code
// (the same chips as in the page body), nothing else of Markdown.
import { Fragment } from 'react';

export function Inline({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{breakable(p)}</code> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** Long code may wrap after a tag, comma, pipe, dot or slash, so it never tears inside a name. */
export function breakable(code: string) {
  if (code.length < 20) return code;
  return code.split(/(?<=[>,|./])(?=.)/).map((part, i) => <Fragment key={i}>{i ? <wbr /> : null}{part}</Fragment>);
}
