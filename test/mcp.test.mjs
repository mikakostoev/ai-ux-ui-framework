// MCP integration test: spawns the real MCP server and drives the agent loop
// over JSON-RPC on stdio — exactly what Claude Code / Codex / Pi do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = resolve(fileURLToPath(new URL('..', import.meta.url)));

function startServer(workspace) {
  const proc = spawn(process.execPath, [join(REPO, 'src/mcp/server.mjs')], {
    cwd: workspace,
    env: { ...process.env, VIBE_DESIGN_WORKSPACE: workspace },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buffer = '';
  let nextId = 0;
  const pending = new Map();
  proc.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id != null && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });
  return {
    proc,
    request(method, params = {}) {
      return new Promise((resolveReq) => {
        const id = ++nextId;
        pending.set(id, resolveReq);
        proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });
    },
    notify(method, params = {}) {
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
    },
    kill() { proc.kill(); },
  };
}

function toolCall(client, name, args = {}) {
  return client.request('tools/call', { name, arguments: args });
}

function callResult(res, name) {
  assert.equal(res.error, undefined, `call ${name} failed: ${JSON.stringify(res.error)}`);
  assert.ok(res.result, `call ${name} returned no result`);
  return res.result;
}

function textOf(result) {
  return result.content.map((c) => c.text).join('\n');
}

test('MCP server: full agent loop over stdio (status → instructions → start → complete → approve)', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'vibe-mcp-'));
  const client = startServer(workspace);

  try {
    // Handshake.
    const init = await client.request('initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'test-agent', version: '1.0.0' },
    });
    assert.equal(init.error, undefined, 'initialize failed');
    assert.equal(init.result.serverInfo.name, 'vibe-design');
    client.notify('notifications/initialized');

    // Tool list: all 10 framework tools are exposed.
    const list = await client.request('tools/list');
    const names = list.result.tools.map((t) => t.name);
    for (const expected of [
      'get_project_status', 'get_framework_rules', 'get_stage_instructions',
      'start_stage', 'complete_stage', 'approve_stage', 'reject_stage',
      'validate_fail', 'get_history', 'get_stage_outputs',
    ]) {
      assert.ok(names.includes(expected), `tool ${expected} missing`);
    }

    // Step 1-2: status.
    const status = callResult(await toolCall(client, 'get_project_status'), 'get_project_status');
    const initial = status.structuredContent.state;
    assert.equal(initial.current_stage, 'DISCOVER');
    assert.equal(initial.status, 'IDLE');

    // Step 3: stage instructions are loaded dynamically.
    const instr = callResult(await toolCall(client, 'get_stage_instructions'), 'get_stage_instructions');
    assert.match(textOf(instr), /STAGE 01\/12 — DISCOVER/);
    assert.match(textOf(instr), /EXIT CRITERIA/);

    // Rules are reachable too.
    const rules = callResult(await toolCall(client, 'get_framework_rules'), 'get_framework_rules');
    assert.match(textOf(rules), /State-Driven Execution/);

    // Guard: cannot start a non-current stage.
    const illegal = callResult(await toolCall(client, 'start_stage', { stage: 'DEFINE' }), 'start_stage');
    assert.equal(illegal.isError, true);
    assert.match(textOf(illegal), /not the current active stage/);

    // Step 4: start and execute DISCOVER.
    const started = callResult(await toolCall(client, 'start_stage', { stage: 'DISCOVER' }), 'start_stage');
    assert.equal(started.isError, undefined);
    assert.equal(started.structuredContent.state.status, 'IN_PROGRESS');

    // Guard: complete without confirmed exit criteria is rejected.
    const badComplete = callResult(
      await toolCall(client, 'complete_stage', { stage: 'DISCOVER', output: 'x', exit_criteria_confirmed: false }),
      'complete_stage'
    );
    assert.equal(badComplete.isError, true);
    assert.match(textOf(badComplete), /Exit Criteria/);

    // Step 5-6: pass the result; framework saves it and checks exit criteria.
    const completed = callResult(
      await toolCall(client, 'complete_stage', {
        stage: 'DISCOVER',
        output: 'Product: fitness app\nAudience: gym goers\nProblem: no progress tracking\nContext: mobile\nOpen Questions: pricing\nAssumptions: iOS first',
        exit_criteria_confirmed: true,
      }),
      'complete_stage'
    );
    assert.equal(completed.isError, undefined);
    const completedState = completed.structuredContent.state;
    assert.equal(completedState.status, 'COMPLETED');
    assert.equal(completedState.pending_approval, true);
    assert.match(textOf(completed), /Human approval required/);

    // Guard: agent cannot approve a stage without pending approval.
    const badApprove = callResult(await toolCall(client, 'approve_stage', { stage: 'DEFINE' }), 'approve_stage');
    assert.equal(badApprove.isError, true);

    // Step 8: human approval → next stage begins.
    const approved = callResult(await toolCall(client, 'approve_stage', { stage: 'DISCOVER', note: 'looks right' }), 'approve_stage');
    assert.equal(approved.isError, undefined);
    const afterApprove = approved.structuredContent.state;
    assert.equal(afterApprove.current_stage, 'DEFINE');
    assert.equal(afterApprove.status, 'IDLE');
    assert.equal(afterApprove.pending_approval, false);

    // History reflects the loop.
    const history = callResult(await toolCall(client, 'get_history', { limit: 10 }), 'get_history');
    assert.match(textOf(history), /DISCOVER \| START/);
    assert.match(textOf(history), /DISCOVER \| APPROVE/);

    // Database + exported mirror exist in the workspace; the agent never touched them.
    assert.ok(existsSync(join(workspace, '.state', 'workflow.db')), 'SQLite state database must exist');
    const mirror = JSON.parse(readFileSync(join(workspace, '00_MASTER', 'workflow-state.json'), 'utf8'));
    assert.equal(mirror.current_stage, 'DEFINE');
  } finally {
    client.kill();
  }
});
