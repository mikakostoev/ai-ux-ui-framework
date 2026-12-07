#!/usr/bin/env node
// vibe-design CLI.
//   vibe-design init [dir]   scaffold the framework into a project
//   vibe-design mcp          run the Vibe Design MCP server (for agent configs)
//   vibe-design <command>    all orchestrator commands (state, next, start,
//                            complete, approve, reject, validate-fail, history, outputs)
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCli } from '../orchestrator.mjs';
import { scaffoldProject } from '../scaffold.mjs';

const SRC_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));

const [cmd, ...rest] = process.argv.slice(2);

if (cmd === 'init') {
  const target = rest[0] ?? '.';
  if (rest.length > 1) {
    console.error('Usage: vibe-design init [targetDir]');
    process.exit(1);
  }
  const { target: dir, copied } = scaffoldProject(target);
  console.log(`Vibe Design framework initialized in ${dir}`);
  console.log(`Copied: ${copied.join(', ')}`);
  console.log('');
  console.log('Connect an agent:');
  console.log('  Claude Code: .mcp.json already created (run `claude mcp add --scope project vibe-design -- npx -y vibe-design mcp` or edit it)');
  console.log('  Pi:          .pi/mcp.json already created');
  console.log('  Codex:       see integrations/codex/README.md (global ~/.codex/config.toml)');
  process.exit(0);
}

if (cmd === 'mcp') {
  const child = spawn(process.execPath, [join(SRC_DIR, 'mcp', 'server.mjs')], {
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => process.exit(code ?? 1));
} else {
  runCli(process.argv.slice(2));
}
