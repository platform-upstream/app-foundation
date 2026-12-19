// The overview: what the system is, a live screen built from its components (it follows the
// brand and theme switch), the numbers, and the ways in for people and for agents.
import { useState, type ReactNode } from 'react';
import { Amount, Button, Group, Icon, IconChip, Progress, Row, SectionHead, Segment, Status, SwitchButton } from '@ds/Design';
import { meta, nav, SECTION_INFO } from './data';
import { SectionChip, sectionHref } from './sections';
import { FoundationArt } from './SectionPage';
import { BrandSwitch } from './BrandSwitch';
import { useSharedPrefs } from './prefs';
import { Link, useRouter } from './router';
import { copyText } from './copy';



function Showcase() {
  const [range, setRange] = useState<'woche' | 'monat' | 'jahr'>('monat');
  const [remind, setRemind] = useState(true);
  return (
    <div className="docs-showcase" aria-label="Example screen built from the components">
      <div className="docs-showcase__screen" lang="de">
        <SectionHead title="Übersicht" large status={<Status tone="positive" pill>Aktuell</Status>} />
        <Segment label="Zeitraum" value={range} onChange={setRange} options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]} />
        <div className="docs-showcase__figure">
          <span className="docs-showcase__label">Budget Dezember</span>
          <Amount value={1284.5} unit="CHF" hero decimals={2} />
          <Progress value={0.64} label="Budget verbraucht" text="64 % verbraucht" />
        </div>
        <Group>
          <Row lead={<IconChip icon="cart" />} title="Einkauf" subtitle="3 Positionen" value={<Amount value={-86.4} unit="CHF" decimals={2} />} />
          <Row lead={<IconChip icon="utensils" />} title="Restaurant" subtitle="Gestern" value={<Amount value={-42} unit="CHF" decimals={2} />} />
          <Row lead={<IconChip icon="wallet" />} title="Gutschrift" subtitle="Montag" value={<Amount value={250} unit="CHF" decimals={2} tone="auto" signed />} />
        </Group>
        <div className="docs-showcase__actions">
          <SwitchButton checked={remind} onChange={setRemind} icon="bell" size="small">Erinnern</SwitchButton>
          <Button variant="primary" icon="plus">Erfassen</Button>
        </div>
      </div>
    </div>
  );
}

/** A section's tile on the home page: chip, title, count, one line and a drawing or previews. */
function Tile({ id, art, wide }: { id: string; art: ReactNode; wide?: boolean }) {
  const s = nav.sections.find((x) => x.id === id);
  const count = nav.pages.filter((p) => p.section === id).length;
  if (!s || !count) return null;
  return (
    <li className="docs-tile" data-wide={wide ? '' : undefined} data-section={id}>
      <Link to={sectionHref(id)} className="docs-tile__link">
        <span className="docs-tile__art" aria-hidden="true">{art}</span>
        <span className="docs-tile__body">
          <span className="docs-tile__head"><SectionChip id={id} /><span className="docs-tile__title">{s.title}</span><span className="docs-tile__count">{count}</span></span>
          <span className="docs-tile__text">{SECTION_INFO[id]?.blurb}</span>
        </span>
      </Link>
    </li>
  );
}

export function Home() {
  const { loaded } = useRouter();
  const { brand, setBrand } = useSharedPrefs();
  const icons = (loaded.icons ?? []).slice(0, 24);
  const thumbs = loaded.thumbs ?? {};
  const live = Object.entries(thumbs).slice(0, 6);
  return (
    <div className="docs-home">
      <section className="docs-hero">
        <div className="docs-hero__text">
          <Link to="getting-started/changelog/" className="docs-hero__badge"><span className="docs-hero__badge-tag">{meta.version.release}</span>What changed<Icon name="arrowRight" /></Link>
          <h1 tabIndex={-1}>One design system for small, mobile‑first apps</h1>
          <p className="docs-lead">Components, tokens and rules that every app installs. Each app keeps its brand; shapes, spacing, motion and behaviour stay the same.</p>
          <div className="docs-hero__actions">
            <Link to="components/" className="ds-btn ds-btn--primary"><Icon name="grid" />Browse components</Link>
            <Link to="getting-started/apps/" className="ds-btn ds-btn--secondary"><Icon name="rocket" />Get started</Link>
          </div>
          <div className="docs-hero__brand">
            <span className="docs-hero__brand-label">Try a brand</span>
            <BrandSwitch brand={brand} onChange={setBrand} large />
          </div>
        </div>
        <Showcase />
      </section>

      <dl className="docs-stats-band">
        <div><dt>Components</dt><dd>{meta.components}</dd></div>
        <div><dt>Tokens</dt><dd>{meta.tokens}</dd></div>
        <div><dt>Icons</dt><dd>{meta.icons}</dd></div>
        <div><dt>Rules</dt><dd>{meta.rules}</dd></div>
        <div><dt>Lint checks</dt><dd>{meta.lint}</dd></div>
      </dl>

      <section className="docs-explore" aria-labelledby="sections-title">
        <h2 id="sections-title" className="docs-home__h2">Explore</h2>
        <ul className="docs-tiles">
          <Tile id="components" wide art={<span className="docs-tile__thumbs">{live.map(([slug, html]) => <span key={slug} className="docs-thumb docs-thumb--mini" inert dangerouslySetInnerHTML={{ __html: html }} />)}</span>} />
          <Tile id="foundations" art={<span className="docs-tile__arts"><FoundationArt slug="foundations/colour" /><FoundationArt slug="foundations/typography" /></span>} />
          <Tile id="patterns" art={<FoundationArt slug="foundations/layout" />} />
          <Tile id="templates" art={<span className="docs-tile__phones"><span /><span /></span>} />
          <Tile id="getting-started" art={<FoundationArt slug="foundations/tokens" />} />
          <Tile id="content" art={<FoundationArt slug="content/language" />} />
          <Tile id="accessibility" art={<span className="docs-art docs-art--a11y"><span>Aa</span><span>4.5:1</span></span>} />
        </ul>
      </section>

      <section className="docs-agents" aria-labelledby="agents-title">
        <div>
          <h2 id="agents-title" className="docs-home__h2">Built for agents too</h2>
          <p>Coding agents read the same source as people: a rules file in every app, Markdown for every page, JSON for components, tokens and icons, an MCP server and lint rules.</p>
        </div>
        <ul className="docs-agents__links">
          <li><a href={`${meta.siteUrl}/llms.txt`}><Icon name="file" />llms.txt</a></li>
          <li><a href={`${meta.siteUrl}/llms-full.txt`}><Icon name="book" />llms-full.txt</a></li>
          <li><a href={`${meta.siteUrl}/components.json`}><Icon name="grid" />components.json</a></li>
          <li><a href={`${meta.siteUrl}/tokens.json`}><Icon name="sliders" />tokens.json</a></li>
          <li><a href={`${meta.siteUrl}/icons.json`}><Icon name="tag" />icons.json</a></li>
          <li><Link to="getting-started/agents/"><Icon name="cpu" />MCP server and lint</Link></li>
        </ul>
      </section>

      {icons.length > 0 && (
        <section className="docs-icon-strip" aria-labelledby="icons-title">
          <h2 id="icons-title" className="docs-home__h2">{meta.icons} icons, searchable in German and English</h2>
          <ul>
            {icons.map((i) => (
              <li key={i.name}>
                <button type="button" title={i.name} onClick={() => void copyText(i.name, `Icon name "${i.name}"`)}>
                  <Icon name={i.name} /><span className="docs-sr">Copy {i.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="foundations/icons/" className="docs-more">All icons<Icon name="arrowRight" /></Link>
        </section>
      )}
    </div>
  );
}
