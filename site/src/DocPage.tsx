// One documentation page: head (title, summary, copy as Markdown), the generated body with live
// examples, widgets and do/don't pairs in place, the props of its components, related pages.
import { Inline, breakable } from './Inline';
import { Fragment, useEffect, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
import { scrollEdges } from '@ds/scroll-edges';
import { Button, ContextMenu, HeadingLevel, Icon, IconButton, Segment, Status, TextAction } from '@ds/Design';
import { DEVICES, DeviceFrame, type Device } from './DeviceFrame';
import { copyText } from './copy';
import { BASE, meta, type ComponentProps, type ExampleData, type PageData, type PageStatus, type PairHalf } from './data';
import { Link, useLinkCapture, useRouter } from './router';
import { Widget } from './widgets';
import { Playground } from './Playground';
import { Anatomy } from './Anatomy';

const SECTION_TITLE: Record<string, string> = { 'getting-started': 'Getting started', foundations: 'Foundations', components: 'Components', patterns: 'Patterns', templates: 'Templates', content: 'Content', accessibility: 'Accessibility' };

function Html({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLinkCapture(ref);
  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html.replaceAll('%BASE%', BASE) }} />;
}

export function Code({ html, code, label = 'Code' }: { html: string; code: string; label?: string }) {
  return (
    <div className="docs-codeblock">
      <div className="docs-code" dangerouslySetInnerHTML={{ __html: html }} />
      <IconButton icon="copy" label={`Copy ${label.toLowerCase()}`} size="sm" className="docs-copy" onClick={() => void copyText(code, label)} />
    </div>
  );
}

type View = 'fit' | Device;
const VIEWS: { value: View; label: string }[] = [{ value: 'fit', label: 'Fit' }, ...(Object.keys(DEVICES) as Device[]).map((d) => ({ value: d, label: DEVICES[d].label }))];

export function Example({ data, Component, compact }: { data: ExampleData; Component: ComponentType | undefined; compact?: boolean }) {
  const [code, setCode] = useState(false);
  const [view, setView] = useState<View>(data.view ?? 'fit');
  return (
    <figure className="docs-example" data-layout={data.layout} id={`example-${data.id.replace(/\//g, '-')}`}>
      {!compact && (
        <figcaption className="docs-example__head">
          <span className="docs-example__title">{data.title}</span>
          {data.description && <span className="docs-example__desc"><Inline text={data.description} /></span>}
        </figcaption>
      )}
      <div className="docs-preview" data-view={view}>
        {view === 'fit'
          // A page shown inside the docs page: its title is an h3 (one h1 per document)
          ? <div className="docs-preview__inner" lang="de"><HeadingLevel level={3}>{Component ? <Component /> : <p className="docs-muted">Example missing.</p>}</HeadingLevel></div>
          : <DeviceFrame example={data.id} device={view} title={data.title} />}
      </div>
      <div className="docs-example__bar">
        <Segment small inline label={`Width of ${data.title}`} value={view} onChange={setView} options={VIEWS} className="docs-example__views" />
        <TextAction icon={code ? 'chevD' : 'chevR'} onClick={() => setCode((c) => !c)} aria-expanded={code} muted>{code ? 'Hide code' : 'Show code'}</TextAction>
        <TextAction icon="copy" onClick={() => void copyText(data.code, 'Code')} muted>Copy</TextAction>
      </div>
      {code && <div className="docs-example__code"><div className="docs-code" dangerouslySetInnerHTML={{ __html: data.html }} /></div>}
    </figure>
  );
}

/** A whole screen (a template) at phone and desktop width, live in frames, with its code. */
function Screen({ data }: { data: ExampleData }) {
  const [code, setCode] = useState(false);
  return (
    <figure className="docs-screen" id={`screen-${data.id.replace(/\//g, '-')}`}>
      <figcaption className="docs-example__head">
        <span className="docs-example__title">{data.title}</span>
        {data.description && <span className="docs-example__desc"><Inline text={data.description} /></span>}
      </figcaption>
      <div className="docs-screen__frames">
        <DeviceFrame example={data.id} device="phone" title={data.title} />
        <DeviceFrame example={data.id} device="desktop" title={data.title} />
      </div>
      <div className="docs-example__bar">
        <TextAction icon={code ? 'chevD' : 'chevR'} onClick={() => setCode((c) => !c)} aria-expanded={code} muted>{code ? 'Hide code' : 'Show code'}</TextAction>
        <TextAction icon="copy" onClick={() => void copyText(data.code, 'Code')} muted>Copy</TextAction>
        <a className="docs-screen__open" href={`${BASE}frame/?ex=${encodeURIComponent(data.id)}`} target="_blank" rel="noopener">Open alone<Icon name="arrowUpRight" /></a>
      </div>
      {code && <div className="docs-example__code"><div className="docs-code" dangerouslySetInnerHTML={{ __html: data.html }} /></div>}
    </figure>
  );
}

function PairCard({ half, Component, data }: { half: PairHalf; Component?: ComponentType; data?: ExampleData }) {
  const ok = half.kind === 'do';
  return (
    <figure className="docs-pair" data-kind={half.kind}>
      {data && (
        <div className="docs-preview docs-preview--pair" data-layout={data.layout}><div className="docs-preview__inner" lang="de"><HeadingLevel level={3}>{Component ? <Component /> : null}</HeadingLevel></div></div>
      )}
      <figcaption className="docs-pair__text">
        <span className="docs-pair__label"><Icon name={ok ? 'checkCircle' : 'xCircle'} />{ok ? 'Do' : "Don't"}</span>
        <Html html={half.html} />
      </figcaption>
    </figure>
  );
}

export function PropsTable({ comp }: { comp: ComponentProps }) {
  return (
    <section className="docs-props" aria-labelledby={`props-${comp.name}`}>
      <h3 id={comp.name.toLowerCase()}><span id={`props-${comp.name}`}>{comp.name}</span></h3>
      {comp.description && <p className="docs-props__desc"><Inline text={comp.description} /></p>}
      {comp.props.length === 0 ? <p className="docs-muted">No props of its own.</p> : (
        <div className="docs-table-wrap edge-fade" data-ds-scroll-x="" tabIndex={0} role="group" aria-label="Table, scrolls sideways">
          <table className="docs-table docs-proptable">
            <thead><tr><th scope="col">Prop</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr></thead>
            <tbody>
              {comp.props.map((p) => (
                <tr key={p.name}>
                  <th scope="row"><code>{p.name}</code>{p.required && <span className="docs-required" title="required">required</span>}</th>
                  <td data-label="Type"><code className="docs-type">{breakable(p.type)}</code></td>
                  <td data-label="Default" data-empty={p.default ? undefined : ''}>{p.default ? <code>{breakable(p.default)}</code> : <span className="docs-muted">–</span>}</td>
                  <td data-label="Description" data-empty={p.description ? undefined : ''}>{p.description ? <Inline text={p.description} /> : <span className="docs-muted">–</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {comp.nativeText && <p className="docs-props__native">Also takes the {comp.nativeText}.</p>}
      <p className="docs-props__source"><a href={`https://github.com/platform-upstream/app-foundation/blob/main/${comp.source}#L${comp.line}`}>{comp.source.split('/').pop()}:{comp.line}</a></p>
    </section>
  );
}

const PLACEHOLDER = /<div data-(example|widget|pair|screen)="([^"]+)"(?: data-arg="([^"]*)")?><\/div>/g;

function Body({ page, importBlock }: { page: PageData; importBlock: ReactNode }) {
  const { loaded } = useRouter();
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  let first = true;
  PLACEHOLDER.lastIndex = 0;
  while ((m = PLACEHOLDER.exec(page.html))) {
    const before = page.html.slice(last, m.index);
    const [, kind, id, arg] = m;
    // The first example right under the page head (before the intro and the import), so a phone
    // sees the component at once; a hidden h2 keeps the heading order (h1, h2, the example's h3)
    if (first && kind === 'example' && id && page.exampleData[id] && !/<h2/.test(before)) {
      first = false;
      parts.push(<h2 key="ex-h" id="example" className="docs-sr">Example</h2>);
      parts.push(<Example key={`e${i++}`} data={page.exampleData[id]!} Component={loaded.examples[id]} />);
      if (page.playground && page.props[page.playground.component]) parts.push(<Playground key="playground" data={page.playground} comp={page.props[page.playground.component]!} />);
      parts.push(<Fragment key="import">{importBlock}</Fragment>);
      if (before.trim()) parts.push(<Html key={`h${i++}`} html={before} className="docs-prose" />);
      last = m.index + m[0].length;
      continue;
    }
    if (first && /<h2/.test(before)) { first = false; parts.push(<Fragment key="import">{importBlock}</Fragment>); }
    if (before.trim()) parts.push(<Html key={`h${i++}`} html={before} className="docs-prose" />);
    if (kind === 'example' && id) {
      const data = page.exampleData[id];
      if (data) parts.push(<Example key={`e${i++}`} data={data} Component={loaded.examples[id]} />);
    } else if (kind === 'screen' && id) {
      const data = page.exampleData[id];
      if (data) parts.push(<Screen key={`s${i++}`} data={data} />);
    } else if (kind === 'widget' && id) {
      parts.push(<Widget key={`w${i++}`} id={id} arg={arg ?? null} />);
    } else if (kind === 'pair' && id) {
      const pair = page.pairs[Number(id)];
      if (pair) {
        parts.push(
          <div key={`p${i++}`} className="docs-pairs">
            {[pair.do, pair.dont].map((half, k) => half && (
              <PairCard key={k} half={half} Component={half.example ? loaded.examples[half.example] : undefined} data={half.example ? page.exampleData[half.example] : undefined} />
            ))}
          </div>,
        );
      }
    }
    last = m.index + m[0].length;
  }
  const rest = page.html.slice(last);
  if (first) parts.push(<Fragment key="import">{importBlock}</Fragment>);
  if (rest.trim()) parts.push(<Html key={`h${i++}`} html={rest} className="docs-prose" />);
  return <>{parts}</>;
}

function Toc({ page }: { page: PageData }) {
  if (page.toc.length < 2) return null;
  return (
    <nav className="docs-toc" aria-label="On this page">
      <h2 className="docs-toc__title">On this page</h2>
      <ul>{page.toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title}</a></li>)}</ul>
      <div className="docs-toc__agents">
        <a href={`${BASE}${page.slug}.md`}><Icon name="file" />Markdown</a>
        <a href={`${BASE}llms.txt`}><Icon name="zap" />llms.txt</a>
      </div>
    </nav>
  );
}

const REPO = 'https://github.com/platform-upstream/app-foundation';
/** A release after the one this site was built from: in MIGRATING.md, not tagged yet. */
const later = (v: string) => { const a = v.slice(1).split('.').map(Number); const b = meta.version.release.slice(1).split('.').map(Number); return a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!; };
const release = (v: string) => (later(v) > 0 ? `${v} (next)` : v);
const STATUS_TONE = { stable: 'positive', beta: 'warning', deprecated: 'negative' } as const;
const STATUS_LABEL = { stable: 'Stable', beta: 'Beta', deprecated: 'Deprecated' } as const;

/** Status, release and accessibility of a component page, one line under the summary. */
function StatusLine({ status }: { status: PageStatus }) {
  return (
    <dl className="docs-status">
      <div><dt className="docs-sr">Status</dt><dd><Status tone={STATUS_TONE[status.status]} pill>{STATUS_LABEL[status.status]}{status.replacement ? ` · use ${status.replacement}` : ''}</Status></dd></div>
      <div><dt>Since</dt><dd><Link to="getting-started/changelog/">{release(status.since)}</Link></dd></div>
      <div><dt>Changed</dt><dd>{status.changed !== status.since ? <a href="#changes">{release(status.changed)}</a> : <Link to="getting-started/changelog/">{release(status.changed)}</Link>}</dd></div>
      <div><dt>Accessibility</dt><dd><Link to="accessibility/">{status.a11y ? `reviewed ${status.a11y.reviewed}` : 'axe on every build'}</Link></dd></div>
    </dl>
  );
}

/** The page's own Markdown for an agent: copy it, open it, or hand it to a chat assistant. */
function AgentActions({ page }: { page: PageData }) {
  const mdUrl = `${BASE}${page.slug}.md`;
  const absolute = `${meta.siteUrl}/${page.slug}.md`;
  const prompt = `Read ${absolute} and help me use "${page.title}" of this design system in my React app. Follow its rules; the index of all pages is ${meta.siteUrl}/llms.txt.`;
  const copyMarkdown = async () => {
    const res = await fetch(mdUrl);
    await copyText(await res.text(), 'Page as Markdown');
  };
  const open = (url: string) => { window.open(url, '_blank', 'noopener'); };
  return (
    <div className="docs-split" role="group" aria-label="Page for agents">
      <Button size="compact" icon="copy" onClick={() => void copyMarkdown()}>Copy for agents</Button>
      <ContextMenu
        label="More ways to use this page with an agent"
        className="docs-split__more"
        trigger={<Icon name="chevD" />}
        groups={[
          [
            { label: 'View as Markdown', icon: 'file', onSelect: () => { location.href = mdUrl; } },
            { label: 'Copy Markdown link', icon: 'share', onSelect: () => void copyText(absolute, 'Link') },
          ],
          [
            { label: 'Open in Claude', icon: 'arrowUpRight', onSelect: () => open(`https://claude.ai/new?q=${encodeURIComponent(prompt)}`) },
            { label: 'Open in ChatGPT', icon: 'arrowUpRight', onSelect: () => open(`https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`) },
          ],
          [{ label: 'Set up the MCP server', icon: 'zap', onSelect: () => { location.href = `${BASE}getting-started/agents/#mcp-server`; } }],
        ]}
      />
    </div>
  );
}

/** Edit the page's source on GitHub or open an issue with the page filled in. */
function PageFoot({ page }: { page: PageData }) {
  const issue = `${REPO}/issues/new?title=${encodeURIComponent(`Docs: ${page.title}`)}&body=${encodeURIComponent(`Page: ${meta.siteUrl}/${page.slug}/\nVersion: ${meta.version.describe}\n\nWhat I saw (width 390 or 1440, light or dark, browser):\n\nWhat I expected:\n`)}`;
  return (
    <div className="docs-page-foot">
      <a href={`${REPO}/edit/main/${page.source}`}><Icon name="pencil" />Edit this page</a>
      <a href={issue}><Icon name="alert" />Report a problem</a>
      <Link to="getting-started/contributing/">Contributing</Link>
    </div>
  );
}

/** The page's tables that scroll sideways fade the edge with more (scroll-edges' marks). */
function useTableEdges(root: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const wraps = [...(root.current?.querySelectorAll<HTMLElement>('.docs-table-wrap') ?? [])];
    const mark = (el: HTMLElement) => {
      const { start, end } = scrollEdges(el.scrollLeft, el.clientWidth, el.scrollWidth);
      el.toggleAttribute('data-more-start', start);
      el.toggleAttribute('data-more-end', end);
    };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((entries) => { for (const e of entries) mark(e.target as HTMLElement); });
    const onScroll = (e: Event) => mark(e.currentTarget as HTMLElement);
    for (const el of wraps) { ro?.observe(el); el.addEventListener('scroll', onScroll, { passive: true }); }
    return () => { ro?.disconnect(); for (const el of wraps) el.removeEventListener('scroll', onScroll); };
  }, [root, key]);
}

export function DocPage() {
  const { loaded } = useRouter();
  const page = loaded.page as PageData;
  const pageRef = useRef<HTMLDivElement>(null);
  useTableEdges(pageRef, page.slug);
  return (
    <div className="docs-page" ref={pageRef}>
      <article className="docs-article">
        <header className="docs-page-head">
          <p className="docs-eyebrow">{SECTION_TITLE[page.section] ?? page.section}{page.group ? ` · ${page.group}` : ''}</p>
          <h1 tabIndex={-1}>{page.title}</h1>
          <p className="docs-lead">{page.summary}</p>
          {page.status && <StatusLine status={page.status} />}
          <div className="docs-page-actions">
            <AgentActions page={page} />
          </div>
        </header>
        <Body page={page} importBlock={page.importHtml && page.importCode ? <Code html={page.importHtml} code={page.importCode} label="Import" /> : null} />
        {page.anatomy && <Anatomy data={page.anatomy} Component={loaded.examples[page.anatomy.example]} title={page.title} />}
        {page.components.length > 0 && (
          <section className="docs-props-all">
            <h2 id="props"><a className="docs-anchor" href="#props" aria-hidden="true" tabIndex={-1}>#</a>Props</h2>
            <p className="docs-muted">Generated from the TypeScript source; {meta.components} components in total.</p>
            {page.components.map((c) => page.props[c] && <PropsTable key={c} comp={page.props[c]} />)}
          </section>
        )}
        {page.changes.length > 0 && (
          <section className="docs-changes">
            <h2 id="changes"><a className="docs-anchor" href="#changes" aria-hidden="true" tabIndex={-1}>#</a>Changes</h2>
            <p className="docs-muted">The last releases that changed {page.components.length > 1 ? 'these components' : page.components[0]}; all of them in the <Link to="getting-started/changelog/">changelog</Link>.</p>
            {page.changes.map((r) => (
              <div key={r.version} className="docs-changes__release">
                <h3>{r.version}</h3>
                <ul>{r.html.map((h, i) => <li key={i} dangerouslySetInnerHTML={{ __html: h }} />)}</ul>
              </div>
            ))}
          </section>
        )}
        {page.related.length > 0 && (
          <section className="docs-related">
            <h2 id="related">Related</h2>
            <ul className="docs-related__list">
              {page.related.map((r) => <li key={r.slug}><Link to={`${r.slug}/`}><Icon name="arrowRight" />{r.title}</Link></li>)}
            </ul>
          </section>
        )}
        <PageFoot page={page} />
        <nav className="docs-pager" aria-label="Previous and next page">
          {page.prev ? <Link to={`${page.prev.slug}/`} className="docs-pager__prev"><span>Previous</span>{page.prev.title}</Link> : <span />}
          {page.next ? <Link to={`${page.next.slug}/`} className="docs-pager__next"><span>Next</span>{page.next.title}</Link> : <span />}
        </nav>
      </article>
      <Toc page={page} />
    </div>
  );
}

export function NotFound() {
  return (
    <div className="docs-page">
      <article className="docs-article">
        <header className="docs-page-head">
          <p className="docs-eyebrow">404</p>
          <h1 tabIndex={-1}>Page not found</h1>
          <p className="docs-lead">This address has no page. Search or start from the overview.</p>
          <div className="docs-page-actions"><Link to="" className="ds-btn ds-btn--primary">Overview</Link></div>
        </header>
      </article>
    </div>
  );
}

