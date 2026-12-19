// How each MCP client adds the design server (checked against the clients' docs, 2026-12): the
// widget `mcp-setup` on the Agents page shows one tab per client, the Markdown twin all of them.
// A one-click link only where the client has one (Cursor, VS Code); the rest is a command or a
// config file. Each release also carries the server as a prebuilt binary (no Go needed):
// `design-mcp-<os>-<arch>[.exe]` plus `checksums.txt`; with `run = 'binary'` the clients start
// `design-mcp` from the PATH instead of `go run`.

export const MODULE = 'github.com/platform-upstream/app-foundation/cmd/design-mcp';
export const RELEASES = 'https://github.com/platform-upstream/app-foundation/releases';
const TARGETS = [
  ['darwin', 'arm64', 'macOS, Apple silicon'], ['darwin', 'amd64', 'macOS, Intel'],
  ['linux', 'amd64', 'Linux x86-64'], ['linux', 'arm64', 'Linux ARM64'],
  ['windows', 'amd64', 'Windows x64'], ['windows', 'arm64', 'Windows ARM64'],
];

// `latest` is the newest stable release; a version such as v1.36.0 pins it (the app's go.mod).
const releaseBase = (version) => (version === 'latest' ? `${RELEASES}/latest/download` : `${RELEASES}/download/${version}`);

export function mcpBinary(version = 'latest') {
  const base = releaseBase(version);
  const files = TARGETS.map(([os, arch, label]) => {
    const file = `design-mcp-${os}-${arch}${os === 'windows' ? '.exe' : ''}`;
    return { label, file, href: `${base}/${file}` };
  });
  const unix = [
    'os=$(uname -s | tr \'[:upper:]\' \'[:lower:]\'); arch=$(uname -m)',
    'case $arch in x86_64) arch=amd64 ;; aarch64) arch=arm64 ;; esac',
    `base=${base}`,
    'cd "$(mktemp -d)" && curl -fsSLO "$base/design-mcp-$os-$arch" -O "$base/checksums.txt"',
    'grep " design-mcp-$os-$arch\\$" checksums.txt | shasum -a 256 -c',
    'mkdir -p ~/.local/bin && install -m 755 "design-mcp-$os-$arch" ~/.local/bin/design-mcp',
  ].join('\n');
  const windows = [
    'New-Item -ItemType Directory -Force "$HOME\\bin" | Out-Null',
    `Invoke-WebRequest ${base}/design-mcp-windows-amd64.exe -OutFile "$HOME\\bin\\design-mcp.exe"`,
  ].join('\n');
  return {
    files,
    checksums: { file: 'checksums.txt', href: `${base}/checksums.txt` },
    steps: [
      { text: 'macOS and Linux: download the binary for this machine, check it against `checksums.txt` and put it on the PATH as `design-mcp` (`~/.local/bin`):', lang: 'bash', code: unix },
      { text: 'Windows (PowerShell; ARM: `design-mcp-windows-arm64.exe`). Put `%USERPROFILE%\\bin` on the PATH, or give the client the full path as the command:', lang: 'powershell', code: windows },
      { text: 'Pin it like the Go module: `download/<version>` in place of `latest/download`, the version in the app\'s `go.mod`. A binary saved from a browser on macOS needs `xattr -d com.apple.quarantine design-mcp` once.', lang: '', code: '' },
    ],
  };
}

export function mcpClients(version = 'latest', run = 'go') {
  const pkg = `${MODULE}@${version}`;
  const binary = run === 'binary';
  const server = binary ? { command: 'design-mcp', args: [] } : { command: 'go', args: ['run', pkg] };
  const line = binary ? 'design-mcp' : `go run ${pkg}`;
  const json = (o) => JSON.stringify(o, null, 2);
  const mcpServers = json({ mcpServers: { design: server } });
  const cursorConfig = Buffer.from(JSON.stringify(server)).toString('base64');
  const vscode = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'design', type: 'stdio', ...server }))}`;
  return [
    {
      id: 'claude-code', label: 'Claude Code',
      steps: [
        { text: 'In the app\'s repository (`--scope project` writes `.mcp.json` for everyone; `--scope user` for all your projects):', lang: 'bash', code: `claude mcp add --transport stdio --scope project design -- ${line}` },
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
        { text: 'OpenAI Codex CLI:', lang: 'bash', code: `codex mcp add design -- ${line}` },
        { text: 'Or in `~/.codex/config.toml`:', lang: 'toml', code: `[mcp_servers.design]\ncommand = "${server.command}"\nargs = ${JSON.stringify(server.args).replace(/,/g, ', ')}` },
      ],
    },
    {
      id: 'gemini', label: 'Gemini CLI',
      steps: [
        { text: 'Gemini CLI (`-s project` for the repository only):', lang: 'bash', code: `gemini mcp add -s user design ${line}` },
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

// The site's widget data: the clients with `go run` and with the binary, and the downloads.
export function mcpData() {
  return { go: mcpClients('latest', 'go'), binary: mcpClients('latest', 'binary'), download: mcpBinary() };
}

const mdSteps = (out, steps) => {
  for (const s of steps) {
    out.push(s.text, '');
    if (s.code) out.push(`\`\`\`${s.lang}`, s.code, '```', '');
  }
};

export function mcpMarkdown() {
  const out = ['How to add the server, per client (one-click links where the client has them):', ''];
  for (const c of mcpClients()) {
    out.push(`**${c.label}.**${c.link ? ` One click: [${c.link.label}](${c.link.href}).` : ''}`, '');
    mdSteps(out, c.steps);
  }
  const b = mcpBinary();
  out.push('**Prebuilt binary (no Go).** Every release carries the server for macOS, Linux and Windows:', '');
  out.push(b.files.map((f) => `[${f.file}](${f.href}) (${f.label})`).join(', ') + `, [${b.checksums.file}](${b.checksums.href}) (SHA-256).`, '');
  mdSteps(out, b.steps);
  out.push('Then add it to the client as above with `design-mcp` in place of `go run …`, e.g. `claude mcp add --transport stdio --scope project design -- design-mcp`; in a config file `"command": "design-mcp", "args": []`.', '');
  return out.join('\n');
}
