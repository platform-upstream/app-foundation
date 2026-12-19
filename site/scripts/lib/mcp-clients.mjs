// How each MCP client adds the design server (checked against the clients' docs, 2026-12): the
// widget `mcp-setup` on the Agents page shows one tab per client, the Markdown twin all of them.
// A one-click link only where the client has one (Cursor, VS Code); the rest is a command or a
// config file.

export const MODULE = 'github.com/platform-upstream/app-foundation/cmd/design-mcp';

export function mcpClients(version = 'latest') {
  const pkg = `${MODULE}@${version}`;
  const server = { command: 'go', args: ['run', pkg] };
  const json = (o) => JSON.stringify(o, null, 2);
  const mcpServers = json({ mcpServers: { design: server } });
  const cursorConfig = Buffer.from(JSON.stringify(server)).toString('base64');
  const vscode = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'design', type: 'stdio', ...server }))}`;
  return [
    {
      id: 'claude-code', label: 'Claude Code',
      steps: [
        { text: 'In the app\'s repository (`--scope project` writes `.mcp.json` for everyone; `--scope user` for all your projects):', lang: 'bash', code: `claude mcp add --transport stdio --scope project design -- go run ${pkg}` },
      ],
    },
    {
      id: 'claude-desktop', label: 'Claude Desktop',
      steps: [
        { text: 'Settings, Developer, Edit Config opens `claude_desktop_config.json` (macOS `~/Library/Application Support/Claude/`, Windows `%APPDATA%\\Claude\\`, Linux `~/.config/Claude/`). Add the server, then quit and reopen the app:', lang: 'json', code: mcpServers },
      ],
    },
    {
      id: 'cursor', label: 'Cursor',
      link: { label: 'Add to Cursor', href: `cursor://anysphere.cursor-deeplink/mcp/install?name=design&config=${encodeURIComponent(cursorConfig)}` },
      steps: [
        { text: 'Or by hand in `.cursor/mcp.json` (the project) or `~/.cursor/mcp.json` (all projects):', lang: 'json', code: mcpServers },
      ],
    },
    {
      id: 'vscode', label: 'VS Code',
      link: { label: 'Install in VS Code', href: `https://vscode.dev/redirect?url=${encodeURIComponent(vscode)}` },
      steps: [
        { text: 'Or from a terminal:', lang: 'bash', code: `code --add-mcp '${JSON.stringify({ name: 'design', type: 'stdio', ...server })}'` },
        { text: 'Or in `.vscode/mcp.json` (GitHub Copilot agent mode):', lang: 'json', code: json({ servers: { design: { type: 'stdio', ...server } } }) },
      ],
    },
    {
      id: 'codex', label: 'Codex',
      steps: [
        { text: 'OpenAI Codex CLI:', lang: 'bash', code: `codex mcp add design -- go run ${pkg}` },
        { text: 'Or in `~/.codex/config.toml`:', lang: 'toml', code: `[mcp_servers.design]\ncommand = "go"\nargs = ["run", "${pkg}"]` },
      ],
    },
    {
      id: 'gemini', label: 'Gemini CLI',
      steps: [
        { text: 'Gemini CLI (`-s project` for the repository only):', lang: 'bash', code: `gemini mcp add -s user design go run ${pkg}` },
        { text: 'Or in `.gemini/settings.json`:', lang: 'json', code: mcpServers },
      ],
    },
    {
      id: 'zed', label: 'Zed',
      steps: [
        { text: 'In Zed\'s `settings.json`:', lang: 'json', code: json({ context_servers: { design: { ...server, env: {} } } }) },
      ],
    },
    {
      id: 'other', label: 'Other',
      steps: [
        { text: 'Windsurf, Devin and most other clients read the same `mcpServers` shape from their MCP config file:', lang: 'json', code: mcpServers },
      ],
    },
  ];
}

export function mcpMarkdown() {
  const out = ['How to add the server, per client (one-click links where the client has them):', ''];
  for (const c of mcpClients()) {
    out.push(`**${c.label}.**${c.link ? ` One click: [${c.link.label}](${c.link.href}).` : ''}`, '');
    for (const s of c.steps) out.push(s.text, '', `\`\`\`${s.lang}`, s.code, '```', '');
  }
  return out.join('\n');
}
