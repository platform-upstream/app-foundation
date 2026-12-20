// Text from the TypeScript doc comments and the example headers with its `code` spans as code
// (the same chips as in the page body), nothing else of Markdown.
import { Fragment, type CSSProperties } from 'react';
import { codeParts, indentOf, inlineParts, joinPieces } from './codeBreak';

export function Inline({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{breakable(p)}</code> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** Inline code up to 28 characters never breaks; longer code wraps at its spaces and inside a word only
 *  after a slash (or a dot, comma or pipe of a long word), never at a hyphen; a piece still over 30
 *  characters (a hash) scrolls sideways (codeBreak.ts; the same as codePieces in gen.mjs). */
export function breakable(code: string) {
  return joinPieces(inlineParts(code), (p, i) => <span key={i} className={p.length > 30 ? 'docs-any' : 'docs-nw'}>{p}</span>, (i) => <wbr key={`w${i}`} />);
}

/** A block of plain code with the same wrapping as the highlighted blocks: each line in a `.line` that
 *  hangs a wrapped part under its own indent, names never torn at their hyphens. */
export function CodeLines({ code }: { code: string }) {
  return <>{code.replace(/\n$/, '').split('\n').map((line, n) => (
    <Fragment key={n}>
      {n > 0 && '\n'}
      <span className="line" style={indentOf(line) ? { '--docs-indent': indentOf(line) } as CSSProperties : undefined}>
        {/^[ \t]+/.test(line) && <span className="docs-ind">{/^[ \t]+/.exec(line)![0]}</span>}
        {joinPieces(codeParts(line.replace(/^[ \t]+/, ''), true), (p, i) => <span key={i} className="docs-nw">{p}</span>, (i) => <wbr key={`w${i}`} />)}
      </span>
    </Fragment>
  ))}</>;
}
