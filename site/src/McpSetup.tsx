// MCP setup per client (widget `mcp-setup`): one tab per client, a one-click link where the client
// has one, the command or config to copy. The data: scripts/lib/mcp-clients.mjs.
import { useState } from 'react';
import { ButtonLink, IconButton, Tabs } from '@ds/Design';
import clients from './generated/mcp.json';
import { copyText } from './copy';

interface Step { text: string; lang: string; code: string }
interface Client { id: string; label: string; link?: { label: string; href: string }; steps: Step[] }

const md = (s: string) => s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));

export function McpSetup() {
  const list = clients as Client[];
  const [id, setId] = useState(list[0]!.id);
  const c = list.find((x) => x.id === id) ?? list[0]!;
  return (
    <div className="docs-mcp">
      <Tabs items={list.map((x) => ({ id: x.id, label: x.label }))} value={id} onChange={setId} label="MCP client" idBase="mcp" />
      <div className="docs-mcp__panel" role="tabpanel" aria-labelledby={`mcp-${c.id}`}>
        {c.link && <p><ButtonLink href={c.link.href} icon="zap" size="compact">{c.link.label}</ButtonLink></p>}
        {c.steps.map((s, i) => (
          <div key={i}>
            <p>{md(s.text)}</p>
            <div className="docs-codeblock">
              <div className="docs-code"><pre><code>{s.code}</code></pre></div>
              <IconButton icon="clip" label="Copy" size="sm" className="docs-copy" onClick={() => void copyText(s.code, c.label)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
