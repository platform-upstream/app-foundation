// MCP setup per client (widget `mcp-setup`): one tab per client, a one-click link where the client
// has one, the command or config to copy; run with Go (`go run …@latest`) or with the prebuilt
// binary of the release (downloads, install, then `design-mcp`). The data: scripts/lib/mcp-clients.mjs.
import { useState } from 'react';
import { ButtonLink, IconButton, Segment, Tabs } from '@ds/Design';
import data from './generated/mcp.json';
import { shortCode } from './codeBreak';
import { copyText } from './copy';
import { CodeLines, breakable } from './Inline';

interface Step { text: string; lang: string; code: string }
interface Client { id: string; label: string; link?: { label: string; href: string }; steps: Step[] }
interface Download { files: { label: string; file: string; href: string }[]; checksums: { file: string; href: string }; steps: Step[] }
type Run = 'go' | 'binary';

const md = (s: string) => s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith('`') ? <code key={i}>{breakable(p.slice(1, -1))}</code> : p));
const RUNS: { value: Run; label: string }[] = [{ value: 'go', label: 'Go' }, { value: 'binary', label: 'Prebuilt binary' }];

function Steps({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <>
      {steps.map((s, i) => (
        <div key={i}>
          <p>{md(s.text)}</p>
          {s.code && (
            <div className={`docs-codeblock${shortCode(s.code) ? ' docs-codeblock--short' : ''}`}>
              <div className="docs-code"><pre><code><CodeLines code={s.code} /></code></pre></div>
              <IconButton icon="copy" label="Copy" size="sm" className="docs-copy" onClick={() => void copyText(s.code, label)} />
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export function McpSetup() {
  const [run, setRun] = useState<Run>('go');
  const list = (run === 'binary' ? data.binary : data.go) as Client[];
  const download = data.download as Download;
  const [id, setId] = useState(list[0]!.id);
  const c = list.find((x) => x.id === id) ?? list[0]!;
  return (
    <div className="docs-mcp">
      <Segment small label="Run the server with" value={run} onChange={setRun} options={RUNS} className="docs-mcp__run" />
      {run === 'binary' && (
        <div className="docs-mcp__download">
          <p>Every release carries the server for macOS, Linux and Windows, no Go needed (newest stable release, SHA-256 in <a href={download.checksums.href}><code>{download.checksums.file}</code></a>):</p>
          <ul className="docs-mcp__files">
            {download.files.map((f) => <li key={f.file}><a href={f.href}><code>{f.file}</code></a> {f.label}</li>)}
          </ul>
          <Steps steps={download.steps} label="Install" />
        </div>
      )}
      <Tabs items={list.map((x) => ({ id: x.id, label: x.label }))} value={id} onChange={setId} label="MCP client" idBase="mcp" />
      <div className="docs-mcp__panel" role="tabpanel" aria-labelledby={`mcp-${c.id}`}>
        {c.link && <p><ButtonLink href={c.link.href} icon="zap" size="compact">{c.link.label}</ButtonLink></p>}
        <Steps steps={c.steps} label={c.label} />
      </div>
    </div>
  );
}
