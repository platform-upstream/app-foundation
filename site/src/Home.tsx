// The overview: what the system is, a live screen built from its components (it follows the
// brand and theme switch), the numbers, and the ways in for people and for agents.
import { useState } from 'react';
import { Amount, Button, Group, Icon, IconChip, Progress, Row, SectionHead, Segment, Status, SwitchButton } from '@ds/Design';
import { meta, nav } from './data';
import { Link, useRouter } from './router';
import { copyText } from './copy';

const ENTRIES = [
  { id: 'getting-started', icon: 'rocket', text: 'Install the module in an app, or point an agent at the rules, the MCP server and the lint checks.' },
  { id: 'foundations', icon: 'sliders', text: 'Colour roles, type, spacing, the five radius levels, elevation, motion and the icon set — all tokens.' },
  { id: 'components', icon: 'grid', text: 'Every component with live examples, rules, do and don\'t, accessibility notes and its props.' },
  { id: 'patterns', icon: 'listChecks', text: 'Forms, lists, sheets, empty states and loading: how the parts combine into screens.' },
  { id: 'content', icon: 'pencil', text: 'Writing the interface: short German labels, numbers in de-CH format, no filler.' },
  { id: 'accessibility', icon: 'shield', text: 'Contrast, focus, target sizes, screen readers and reduced motion, built in and checked.' },
] as const;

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

export function Home() {
  const { loaded } = useRouter();
  const sections = nav.sections.map((s) => ({ ...s, count: nav.pages.filter((p) => p.section === s.id).length }));
  const icons = (loaded.icons ?? []).slice(0, 24);
  return (
    <div className="docs-home">
      <section className="docs-hero">
        <div className="docs-hero__text">
          <p className="docs-eyebrow">Module design · app-foundation</p>
          <h1 tabIndex={-1}>One design system for small, mobile-first apps</h1>
          <p className="docs-lead">React components, tokens and rules that apps install from the frontend registry. Each app keeps its own brand; the shapes, spacing, motion and behaviour stay the same everywhere. Every page here is generated from the source, and every page is also Markdown for agents.</p>
          <div className="docs-hero__actions">
            <Link to="getting-started/apps/" className="ds-btn ds-btn--primary"><Icon name="rocket" />Get started</Link>
            <Link to="getting-started/agents/" className="ds-btn ds-btn--secondary"><Icon name="zap" />For agents</Link>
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

      <section className="docs-entries" aria-labelledby="sections-title">
        <h2 id="sections-title" className="docs-home__h2">Sections</h2>
        <ul className="docs-entries__grid">
          {ENTRIES.map((e) => {
            const s = sections.find((x) => x.id === e.id);
            const first = nav.pages.find((p) => p.section === e.id);
            if (!s || !first) return null;
            return (
              <li key={e.id}>
                <Link to={`${first.slug}/`} className="docs-entry">
                  <span className="docs-entry__icon" aria-hidden="true"><Icon name={e.icon} /></span>
                  <span className="docs-entry__title">{s.title}<span className="docs-entry__count">{s.count} {s.count === 1 ? 'page' : 'pages'}</span></span>
                  <span className="docs-entry__text">{e.text}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="docs-agents" aria-labelledby="agents-title">
        <div>
          <h2 id="agents-title" className="docs-home__h2">Built for agents too</h2>
          <p>Coding agents read the same source as people: a rules file installed into every app, <code>llms.txt</code> and one Markdown file per page, JSON indexes of components, tokens (W3C design tokens) and icons, an MCP server and lint rules that catch what the rules forbid.</p>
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
