// The landing page: a hero with a phone that runs through real screens (the template captures,
// in the site's brand and theme) and live components floating around it, the brands, the
// numbers, the components running past as live previews, the sections as tiles, the agent side
// as an editor, the icons as a wall. Motion: CSS only (scroll-driven where the browser has it),
// none with reduced motion, and one button stops it; every moving part is transformed, nothing
// shifts the layout. The home page has no sidebar: the menu button opens the pages.
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Amount, Icon, IconButton, Progress, Segment, Status, SwitchButton } from '@ds/Design';
import { BASE, meta, nav, SECTION_INFO } from './data';
import { Link, useRouter } from './router';
import { copyText } from './copy';
import { SectionChip, sectionHref } from './sections';
import { FoundationArt } from './SectionPage';
import { BRANDS, brandFontsReady, preloadBrandFonts, useSharedPrefs, type BrandId } from './prefs';
import { pointOf, revealChange } from './reveal';
import { useThumbFit } from './thumbfit';
import { Shot, useBrandAfterMount } from './shot';

const SCREENS = ['overview', 'list', 'form', 'settings', 'first-start'] as const;
/** The phone's rhythm (site.css docs-phone-slide): a new screen every STEP ms, pushed in for PUSH ms. */
const STEP = 3500, PUSH = 700;
const INSTALL = 'go tool frontend-registry install -target . -modules design';
/** Icons for the wall: the ones an app's content needs first, then the rest. */
/** Glyphs that read as another one on the wall (share/upload, undo/reply): one of each pair. */
const LOOKALIKE = ['upload', 'reply'];
const ICON_FIRST = ['wallet', 'landmark', 'piggy', 'card', 'receipt', 'cart', 'basket', 'tag', 'ticket', 'euro', 'chart', 'trending', 'calendar', 'clock', 'house', 'building', 'users', 'heart', 'gift', 'utensils', 'plane', 'bike', 'mapPin', 'flame'];

/** The hero's phone: five screens in turn, each new one slides in over the last. */
function Phone() {
  const brand = useBrandAfterMount();
  return (
    <div className="docs-phone" aria-hidden="true">
      <i className="docs-phone__key" data-key="action" /><i className="docs-phone__key" data-key="up" /><i className="docs-phone__key" data-key="down" /><i className="docs-phone__key" data-key="power" />
      <div className="docs-phone__screen">
        <span className="docs-phone__status"><span>9:41</span><span className="docs-phone__bars" /></span>
        {SCREENS.map((s, i) => <div key={s} className="docs-phone__slide" style={{ '--i': i } as CSSProperties}><Shot name={s} kind="phone" brand={brand} eager={i === 0} /></div>)}
        <i className="docs-phone__home" />
      </div>
      <div className="docs-phone__island" />
    </div>
  );
}

/** Live components around the phone: they follow the brand and the theme, and they work. */
function Floats() {
  const [range, setRange] = useState<'woche' | 'monat' | 'jahr'>('monat');
  const [remind, setRemind] = useState(true);
  return (
    <div className="docs-floats" lang="de">
      <div className="docs-float docs-float--amount" style={{ '--d': '0s' } as CSSProperties}>
        <span className="docs-float__label">Budget Dezember</span>
        <Amount value={1284.5} unit="CHF" hero decimals={2} />
        <Progress value={0.64} label="Budget verbraucht" text="64 % verbraucht" />
      </div>
      <div className="docs-float docs-float--segment" style={{ '--d': '-1.4s' } as CSSProperties}>
        <Segment label="Zeitraum" value={range} onChange={setRange} options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]} />
      </div>
      <div className="docs-float docs-float--toast" style={{ '--d': '-2.6s' } as CSSProperties}>
        <span className="docs-float__check" aria-hidden="true"><Icon name="check" /></span>Gespeichert
      </div>
      <div className="docs-float docs-float--switch" style={{ '--d': '-0.7s' } as CSSProperties}>
        <SwitchButton checked={remind} onChange={setRemind} icon="bell">Erinnern</SwitchButton>
      </div>
      <div className="docs-float docs-float--status" style={{ '--d': '-3.3s' } as CSSProperties}>
        <Status tone="positive" pill>Bezahlt</Status>
      </div>
    </div>
  );
}

/** A number that counts up once it scrolls into view (only if it starts out of view). */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    setN(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 900);
        setN(Math.round(to * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.9 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref} className="docs-count" style={{ '--w': `${String(to).length}ch` } as CSSProperties}>{n}</span>;
}

/** The templates tile's screens, in the site's brand. */
function TemplateScreens() {
  const brand = useBrandAfterMount();
  return <span className="docs-tile__screens"><span className="docs-tile__desk"><Shot name="overview" kind="desktop" brand={brand} /></span><span className="docs-tile__mini"><Shot name="list" kind="phone" brand={brand} /></span></span>;
}

/** A section tile of the bento: a picture, the chip, the title, one line. */
function Tile({ id, art, size }: { id: string; art: ReactNode; size?: 'wide' | 'tall' }) {
  const s = nav.sections.find((x) => x.id === id);
  if (!s) return null;
  return (
    <li className="docs-tile docs-reveal" data-size={size} data-section={id}>
      <Link to={sectionHref(id)} className="docs-tile__link">
        <span className="docs-tile__art" aria-hidden="true">{art}</span>
        <span className="docs-tile__body">
          <span className="docs-tile__head"><SectionChip id={id} /><span className="docs-tile__title">{s.title}</span><Icon name="arrowRight" className="docs-tile__go" /></span>
          <span className="docs-tile__text">{SECTION_INFO[id]?.blurb}</span>
        </span>
      </Link>
    </li>
  );
}

/** A command on one line with a button that copies it. */
function Command({ text, label }: { text: string; label: string }) {
  // Lines break between the tool, its verb and each flag with its value, never inside one
  const parts = text.split(/ (?=frontend-registry|install|check|-)/);
  return (
    <div className="docs-cmd">
      <code><span aria-hidden="true">$ </span>{parts.map((p, i) => <Fragment key={i}>{i > 0 && ' '}<span className="docs-cmd__part">{p}</span></Fragment>)}</code>
      <IconButton icon="copy" label={label} onClick={() => void copyText(text, 'Command')} />
    </div>
  );
}

// Each line in chunks that never break inside (an argument, a quoted query, a name with its
// separator): a narrow phone wraps the line between them
const AGENT_LINES: { kind: 'cmd' | 'out' | 'ok' | 'warn'; text: string[] }[] = [
  { kind: 'cmd', text: ['design-mcp'] },
  { kind: 'out', text: ['search_components', '"betrag eingeben"'] },
  { kind: 'ok', text: ['AmountField ·', 'NumberField ·', 'Amount'] },
  { kind: 'out', text: ['check_snippet', '<input type="number" />'] },
  { kind: 'warn', text: ['design/no-number-input:', 'use AmountField', 'or NumberField'] },
  { kind: 'out', text: ['check_snippet', '<AmountField', 'label="Betrag" … />'] },
  { kind: 'ok', text: ['no findings'] },
];

export function Home() {
  const { loaded } = useRouter();
  const { brand, setBrand } = useSharedPrefs();
  // A brand applies with its fonts loaded (no fallback first), and the band the reader tapped stays
  // where it is: the hero above may wrap differently in the new brand's faces, the scroll takes
  // up the difference in the same frame (the circle reveal captures the corrected page)
  const band = useRef<HTMLElement>(null);
  useEffect(preloadBrandFonts, []);
  const pick = async (b: BrandId, at: { clientX: number; clientY: number } | null) => {
    await brandFontsReady(b);
    const html = document.documentElement;
    const top = band.current?.getBoundingClientRect().top;
    // The browser's own scroll anchoring would correct a second time
    html.style.overflowAnchor = 'none';
    revealChange(at, () => setBrand(b), () => {
      const now = band.current?.getBoundingClientRect().top;
      if (top !== undefined && now !== undefined && Math.abs(now - top) >= 1) scrollTo({ top: scrollY + now - top, behavior: 'instant' });
      requestAnimationFrame(() => requestAnimationFrame(() => { html.style.overflowAnchor = ''; }));
    });
  };
  const [paused, setPaused] = useState(false);
  // The motion stops once the phone's current push has finished, never halfway through it
  const [frozen, setFrozen] = useState(false);
  useEffect(() => {
    if (!paused) { setFrozen(false); return; }
    const anim = root.current?.querySelector('.docs-phone__slide')?.getAnimations()[0];
    const t = typeof anim?.currentTime === 'number' ? anim.currentTime : null;
    // Slide 0 starts 0.7 s early; every 3.5 s a push of 0.7 s begins
    const phase = t === null ? PUSH : (t + PUSH) % STEP;
    const wait = phase < PUSH ? PUSH - phase + 20 : 0;
    const id = setTimeout(() => setFrozen(true), wait);
    return () => clearTimeout(id);
  }, [paused]);
  const icons = loaded.icons ?? [];
  const [named, setNamed] = useState<string | null>(null);
  const wall = [...ICON_FIRST.map((n) => icons.find((i) => i.name === n)).filter((i) => !!i), ...icons.filter((i) => !ICON_FIRST.includes(i.name))].filter((i) => !LOOKALIKE.includes(i.name)).slice(0, 48);
  const shownIcon = wall.find((i) => i.name === named) ?? wall[0];
  const thumbs = Object.entries(loaded.thumbs ?? {}).filter(([slug]) => slug.startsWith('components/'));
  const patternThumb = loaded.thumbs?.['patterns/lists'];
  const componentThumb = loaded.thumbs?.['components/choice-cards'];
  const half = Math.ceil(thumbs.length / 2);
  const rows = [thumbs.slice(0, half), thumbs.slice(half)];
  const titleOf = (slug: string) => nav.pages.find((p) => p.slug === slug)?.title ?? slug;
  // A section's own overview page is its intro, not one of its pages
  const count = (section: string) => nav.pages.filter((p) => p.section === section && p.slug !== `${section}/overview`).length;
  const root = useRef<HTMLDivElement>(null);
  useThumbFit(root, thumbs.length);
  return (
    <div className="docs-home" ref={root} data-paused={frozen ? '' : undefined}>
      <section className="docs-hero" aria-labelledby="home-title">
        <div className="docs-hero__bg" aria-hidden="true"><div className="docs-hero__glow" /></div>
        <div className="docs-hero__text">
          <Link to="getting-started/changelog/" className="docs-hero__badge"><span className="docs-hero__badge-tag">{meta.version.release}</span>What’s new<Icon name="arrowRight" /></Link>
          {/* Explicit lines (site.css "review round 4: landing"): the title breaks at the same places in every brand */}
          <h1 id="home-title" tabIndex={-1}>One design<br className="docs-hero__br" /> language. <span className="docs-hero__accent">Every app<br className="docs-hero__br" /> its own.</span></h1>
          <p className="docs-lead">React components, tokens and the rules for small, German‑language apps on the phone. Each app keeps its brand.</p>
          <div className="docs-hero__actions">
            <Link to="components/" className="ds-btn ds-btn--primary docs-hero__cta"><Icon name="grid" /><span><span className="docs-hero__more">Browse </span>components</span></Link>
            <Link to="getting-started/apps/" className="ds-btn ds-btn--secondary docs-hero__cta"><Icon name="rocket" />Get started</Link>
          </div>
        </div>
        <div className="docs-hero__stage">
          <Phone />
          <Floats />
          <button type="button" className="docs-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? <svg className="ds-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg> : <Icon name="pause" />}<span className="docs-pause__t" aria-hidden="true">{paused ? 'Play' : 'Pause'}</span><span className="docs-sr">{paused ? 'Play the animations' : 'Pause the animations'}</span>
          </button>
        </div>
      </section>

      <section className="docs-brandband" aria-labelledby="brands-title" ref={band}>
        <h2 id="brands-title" className="docs-brandband__label">Try a brand. The whole site follows.</h2>
        <div className="docs-brandband__list" role="radiogroup" aria-labelledby="brands-title">
          {BRANDS.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={brand === b.id} className="docs-brandcard" data-brand-card={b.id} style={{ '--swatch': b.core, '--swatch-end': b.end } as CSSProperties} onPointerEnter={() => void brandFontsReady(b.id)} onFocus={() => void brandFontsReady(b.id)} onClick={(e) => void pick(b.id, pointOf(e))}>
              <span className="docs-brandcard__swatch" aria-hidden="true"><span className="docs-brandcard__check"><Icon name="check" /></span></span>
              <span className="docs-brandcard__name">{b.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="docs-numbers docs-reveal" aria-label="The system in numbers">
        <ul>
          <li><Link to="components/"><span className="docs-numbers__n"><Count to={count('components')} /></span><span className="docs-numbers__l">components</span></Link></li>
          <li><Link to="foundations/tokens/"><span className="docs-numbers__n"><Count to={meta.tokens} /></span><span className="docs-numbers__l">tokens</span></Link></li>
          <li><Link to="foundations/icons/"><span className="docs-numbers__n"><Count to={meta.icons} /></span><span className="docs-numbers__l">icons</span></Link></li>
          <li><Link to="getting-started/agents/"><span className="docs-numbers__n"><Count to={meta.rules} /></span><span className="docs-numbers__l">usage rules</span></Link></li>
        </ul>
      </section>

      {thumbs.length > 0 && (
        <section className="docs-marquee-sec" aria-labelledby="live-title">
          <div className="docs-home__head docs-reveal">
            <p className="docs-home__eyebrow">Live components</p>
            <h2 id="live-title" className="docs-home__h2">Rendered live, in your brand.</h2>
            <p className="docs-home__sub">Real React on the tokens. Pick another brand above and every preview follows.</p>
          </div>
          <div className="docs-marquee">
            {rows.map((row, r) => (
              <div key={r} className="docs-marquee__row" data-dir={r ? 'rev' : 'fwd'} style={{ '--n': row.length } as CSSProperties}>
                <ul className="docs-marquee__track" aria-label={r ? 'More components' : 'Components'}>
                  {[...row, ...row].map(([slug, html], i) => (
                    <li key={`${slug}-${i}`} aria-hidden={i >= row.length ? true : undefined} data-copy={i >= row.length ? '' : undefined}>
                      <Link to={`${slug}/`} className="docs-mcard" tabIndex={i >= row.length ? -1 : undefined}>
                        <span className="docs-mcard__stage"><span className="docs-thumb" aria-hidden="true" inert dangerouslySetInnerHTML={{ __html: html }} /></span>
                        <span className="docs-mcard__name">{titleOf(slug)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="docs-home__more"><Link to="components/" className="docs-more">All {count('components')} components<Icon name="arrowRight" /></Link></div>
        </section>
      )}

      <section className="docs-explore" aria-labelledby="sections-title">
        <div className="docs-home__head docs-reveal">
          <p className="docs-home__eyebrow">Sections</p>
            <h2 id="sections-title" className="docs-home__h2">From the first token to whole screens.</h2>
          <p className="docs-home__sub">{count('templates')} templates to copy, at phone and desktop width, built from the same parts.</p>
        </div>
        <ul className="docs-tiles">
          <Tile id="templates" size="wide" art={<TemplateScreens />} />
          <Tile id="foundations" size="tall" art={<span className="docs-tile__arts">{['colour', 'typography', 'shape', 'motion', 'elevation', 'icons'].map((f) => <span key={f} className="docs-tile__artcell" data-art={f}><FoundationArt slug={`foundations/${f}`} /></span>)}</span>} />
          <Tile id="patterns" art={patternThumb ? <span className="docs-tile__thumb"><span className="docs-thumb" aria-hidden="true" inert dangerouslySetInnerHTML={{ __html: patternThumb }} /></span> : <FoundationArt slug="foundations/layout" />} />
          <Tile id="getting-started" art={<span className="docs-tile__term">{['install', 'check'].map((verb) => <span key={verb} className="docs-tile__cmd"><span className="docs-tile__line"><span><b>$</b> go tool</span><span>frontend-registry</span></span><span className="docs-tile__arg">{[verb, '-target .', '-modules design'].map((w) => <span key={w}>{w}</span>)}</span></span>)}</span>} />
          <Tile id="components" art={componentThumb ? <span className="docs-tile__thumb"><span className="docs-thumb" aria-hidden="true" inert dangerouslySetInnerHTML={{ __html: componentThumb }} /></span> : <FoundationArt slug="foundations/tokens" />} />
          <Tile id="content" art={<span className="docs-art docs-art--copy" lang="de"><s>Bitte klicken Sie hier, um zu speichern</s><span><Icon name="check" />Speichern</span></span>} />
          <Tile id="accessibility" art={<span className="docs-art docs-art--a11y"><span>Aa</span><span>4.5:1</span><span className="docs-art__target">44</span></span>} />
        </ul>
      </section>

      <section className="docs-agentsx" aria-labelledby="agents-title">
        <div className="docs-agentsx__text docs-reveal">
          <p className="docs-home__eyebrow">For agents</p>
            <h2 id="agents-title" className="docs-home__h2">Your agent reads the same rules.</h2>
          <p className="docs-home__sub">Every page is Markdown. Components, tokens and icons are JSON. An MCP server finds the right part and checks the code against the rules.</p>
          <ul className="docs-agentsx__links">
            <li><a href={`${BASE}llms.txt`}><Icon name="file" />llms.txt</a></li>
            <li><a href={`${BASE}components.json`}><Icon name="grid" />components.json</a></li>
            <li><a href={`${BASE}tokens.json`}><Icon name="sliders" />tokens.json</a></li>
            <li><Link to="getting-started/agents/"><Icon name="cpu" />MCP server</Link></li>
          </ul>
        </div>
        <figure className="docs-editor docs-reveal">
          <div className="docs-editor__bar" aria-hidden="true"><span /><span /><span /><span className="docs-editor__title">agent · design-mcp</span></div>
          <ol className="docs-editor__lines" aria-label="An agent using the MCP server">
            {AGENT_LINES.map((l, i) => (
              <li key={i} data-kind={l.kind} style={{ '--i': i } as CSSProperties}>
                <span className="docs-editor__prompt" aria-hidden="true">{l.kind === 'cmd' ? '$' : l.kind === 'out' ? '›' : l.kind === 'warn' ? '!' : '✓'}</span>
                <span className="docs-editor__text">{l.text.map((c, k) => <Fragment key={k}>{k > 0 && ' '}<span className="docs-editor__chunk">{c}</span></Fragment>)}</span>
              </li>
            ))}
          </ol>
        </figure>
      </section>

      {icons.length > 0 && (
        <section className="docs-iconwall" aria-labelledby="icons-title">
          <div className="docs-home__head docs-reveal">
            <p className="docs-home__eyebrow">Icons</p>
            <h2 id="icons-title" className="docs-home__h2">Find an icon in German or English.</h2>
            <p className="docs-home__sub">{meta.icons} glyphs on one grid. Tap one to copy its name.</p>
          </div>
          <ul className="docs-iconwall__grid">
            {wall.map((i, k) => (
              <li key={i.name} style={{ '--k': k } as CSSProperties}>
                <button type="button" data-on={shownIcon?.name === i.name ? "" : undefined} onMouseEnter={() => setNamed(i.name)} onFocus={() => setNamed(i.name)} onClick={() => { setNamed(i.name); void copyText(i.name, `Icon name "${i.name}"`); }}>
                  <Icon name={i.name} /><span className="docs-sr">Copy {i.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {shownIcon && (
            <p className="docs-iconwall__name" aria-live="polite">
              <Icon name={shownIcon.name} /><span lang="de">{shownIcon.de?.[0] ?? shownIcon.name}</span><span className="docs-iconwall__sep" aria-hidden="true">·</span><code>{shownIcon.name}</code>
            </p>
          )}
          <div className="docs-home__more"><Link to="foundations/icons/" className="docs-more">All {meta.icons} icons<Icon name="arrowRight" /></Link></div>
        </section>
      )}

      <section className="docs-final docs-reveal" aria-labelledby="final-title">
        <h2 id="final-title">Start with one screen.</h2>
        <p className="docs-home__sub">Install the module, pick a template, keep your brand.</p>
        <Command text={INSTALL} label="Copy the install command" />
        <div className="docs-hero__actions">
          <Link to="templates/" className="ds-btn ds-btn--primary docs-hero__cta"><Icon name="tv" />See the templates</Link>
          <Link to="getting-started/apps/" className="ds-btn ds-btn--secondary docs-hero__cta"><Icon name="file" />Read the setup</Link>
        </div>
      </section>

      <footer className="docs-homefoot">
        <span>App foundation {meta.version.release}</span>
        <a href="https://github.com/platform-upstream/app-foundation">GitHub</a>
        <Link to="getting-started/changelog/">Changelog</Link>
        <a href={`${BASE}llms.txt`}>llms.txt</a>
      </footer>
    </div>
  );
}
