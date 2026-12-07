// Guard tests: prove that the state machine technically blocks illegal transitions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../src/db.mjs';
import * as sm from '../src/state-machine.mjs';

const NOW = '2026-12-07T16:45:03Z';

function freshWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'uxui-test-'));
  return dir;
}

function setup(overrides = {}) {
  const ws = freshWorkspace();
  const db = openDb(join(ws, '.state', 'workflow.db'));
  sm.initDb(db, NOW);
  seed(db, overrides);
  return { ws, db };
}

function seed(db, overrides) {
  const base = sm.getState(db);
  const s = { ...base, ...overrides };
  db.prepare(
    'UPDATE state SET current_phase=?, current_stage=?, status=?, completed_stages=?, pending_approval=?, approved_decisions=?, next_stage=?, next_action=?, iteration=?, updated_at=? WHERE id=1'
  ).run(s.current_phase, s.current_stage, s.status, JSON.stringify(s.completed_stages),
    s.pending_approval ? 1 : 0, JSON.stringify(s.approved_decisions), s.next_stage, s.next_action, s.iteration, s.updated_at);
}

test('initial state is DISCOVER/IDLE with nothing completed', () => {
  const { db } = setup();
  const s = sm.getState(db);
  assert.equal(s.current_stage, 'DISCOVER');
  assert.equal(s.status, 'IDLE');
  assert.deepEqual(s.completed_stages, []);
  assert.equal(s.pending_approval, false);
});

test('never skip stages: non-current stage cannot start', () => {
  const { ws, db } = setup();
  let res = sm.startStage(db, ws, 'DEFINE', NOW);
  assert.equal(res.ok, false);
  assert.match(res.error, /not the current active stage/);

  res = sm.startStage(db, ws, 'IMPROVE', NOW);
  assert.equal(res.ok, false);
});

test('start → complete → pending approval; next stage blocked until human approves', () => {
  const { ws, db } = setup();
  assert.equal(sm.startStage(db, ws, 'DISCOVER', NOW).ok, true);

  // Completing without output or without exit-criteria check is rejected.
  assert.equal(sm.completeStage(db, ws, { stage: 'DISCOVER', output: '', exitCriteriaChecked: true }, NOW).ok, false);
  assert.equal(sm.completeStage(db, ws, { stage: 'DISCOVER', output: 'x', exitCriteriaChecked: false }, NOW).ok, false);

  const done = sm.completeStage(db, ws, { stage: 'DISCOVER', output: 'DISCOVER output', exitCriteriaChecked: true }, NOW);
  assert.equal(done.ok, true);
  assert.equal(done.state.status, 'COMPLETED');
  assert.equal(done.state.pending_approval, true);
  assert.deepEqual(done.state.completed_stages, ['DISCOVER']);

  // DEFINE cannot start while approval is pending — blocked by the state machine.
  const res = sm.startStage(db, ws, 'DEFINE', NOW);
  assert.equal(res.ok, false);
  assert.match(res.error, /not the current active stage|pending/);

  // The current stage itself cannot be restarted while awaiting approval (status is COMPLETED).
  const again = sm.startStage(db, ws, 'DISCOVER', NOW);
  assert.equal(again.ok, false);
  assert.match(again.error, /approval for DISCOVER is pending/);

  // Approving a stage without pending approval is impossible.
  assert.equal(sm.approveStage(db, ws, { stage: 'DEFINE' }, NOW).ok, false);

  // Human approval releases the gate.
  const appr = sm.approveStage(db, ws, { stage: 'DISCOVER', note: 'ok' }, NOW);
  assert.equal(appr.ok, true);
  assert.equal(appr.state.current_stage, 'DEFINE');
  assert.equal(appr.state.status, 'IDLE');
  assert.equal(appr.state.pending_approval, false);

  // Now DEFINE can start.
  assert.equal(sm.startStage(db, ws, 'DEFINE', NOW).ok, true);
});

test('rejection returns to the same stage, bumps iteration, requires rework', () => {
  const { ws, db } = setup();
  sm.startStage(db, ws, 'DISCOVER', NOW);
  sm.completeStage(db, ws, { stage: 'DISCOVER', output: 'v1', exitCriteriaChecked: true }, NOW);

  const rej = sm.rejectStage(db, ws, { stage: 'DISCOVER', feedback: 'audience is wrong' }, NOW);
  assert.equal(rej.ok, true);
  assert.equal(rej.state.current_stage, 'DISCOVER');
  assert.equal(rej.state.status, 'IN_PROGRESS');
  assert.equal(rej.state.iteration, 1);
  assert.deepEqual(rej.state.completed_stages, []);

  // Completing again with approval → advances.
  sm.completeStage(db, ws, { stage: 'DISCOVER', output: 'v2', exitCriteriaChecked: true }, NOW);
  const appr = sm.approveStage(db, ws, { stage: 'DISCOVER' }, NOW);
  assert.equal(appr.ok, true);
  assert.equal(appr.state.current_stage, 'DEFINE');
});

test('HARD GUARD: IMPROVE cannot start without an APPROVED HUMAN_REVIEW', () => {
  const { ws, db } = setup({
    current_stage: 'IMPROVE',
    status: 'IDLE',
    completed_stages: ['DISCOVER', 'DEFINE', 'FLOW', 'STRUCTURE', 'WIREFRAME', 'DESIGN', 'PROTOTYPE', 'GENERATE', 'SELF_CRITIQUE', 'HUMAN_REVIEW'],
    next_stage: 'VALIDATE',
  });

  // No HUMAN_REVIEW approval in the database → blocked.
  let res = sm.startStage(db, ws, 'IMPROVE', NOW);
  assert.equal(res.ok, false);
  assert.match(res.error, /HARD GUARD: IMPROVE/);

  // Even a REJECTED HUMAN_REVIEW record does not unlock IMPROVE.
  db.prepare('INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)')
    .run('HUMAN_REVIEW', 0, 'REJECTED', 'fix colors', NOW);
  res = sm.startStage(db, ws, 'IMPROVE', NOW);
  assert.equal(res.ok, false);
  assert.match(res.error, /HARD GUARD: IMPROVE/);

  // Only an APPROVED HUMAN_REVIEW record unlocks IMPROVE.
  db.prepare('INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)')
    .run('HUMAN_REVIEW', 0, 'APPROVED', '', NOW);
  res = sm.startStage(db, ws, 'IMPROVE', NOW);
  assert.equal(res.ok, true);
  assert.equal(res.state.status, 'IN_PROGRESS');
});

test('validate-fail is the only backward transition and goes to IMPROVE only', () => {
  const { ws, db } = setup({
    current_stage: 'VALIDATE',
    status: 'COMPLETED',
    pending_approval: true,
    completed_stages: ['DISCOVER', 'DEFINE', 'FLOW', 'STRUCTURE', 'WIREFRAME', 'DESIGN', 'PROTOTYPE', 'GENERATE', 'SELF_CRITIQUE', 'HUMAN_REVIEW', 'IMPROVE', 'VALIDATE'],
    next_stage: null,
  });
  db.prepare('INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)')
    .run('HUMAN_REVIEW', 0, 'APPROVED', '', NOW);

  // validate-fail outside VALIDATE is impossible.
  const other = setup({ current_stage: 'DISCOVER', status: 'IN_PROGRESS' });
  assert.equal(sm.failValidate(other.db, other.ws, { reason: 'x' }, NOW).ok, false);

  const res = sm.failValidate(db, ws, { reason: '2 criteria FAIL' }, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.state.current_stage, 'IMPROVE');
  assert.equal(res.state.status, 'IDLE');
  assert.equal(res.state.iteration, 1);
  assert.equal(res.state.next_stage, 'VALIDATE');
  assert.deepEqual(res.state.completed_stages.filter((x) => x === 'VALIDATE'), []);

  // The rework loop can run: IMPROVE → VALIDATE again.
  assert.equal(sm.startStage(db, ws, 'IMPROVE', NOW).ok, true);
  sm.completeStage(db, ws, { stage: 'IMPROVE', output: 'fixed', exitCriteriaChecked: true }, NOW);
  const appr = sm.approveStage(db, ws, { stage: 'IMPROVE' }, NOW);
  assert.equal(appr.ok, true);
  assert.equal(appr.state.current_stage, 'VALIDATE');
});

test('final approval of VALIDATE completes the workflow', () => {
  const { ws, db } = setup({
    current_stage: 'VALIDATE',
    status: 'COMPLETED',
    pending_approval: true,
    completed_stages: ['DISCOVER', 'DEFINE', 'FLOW', 'STRUCTURE', 'WIREFRAME', 'DESIGN', 'PROTOTYPE', 'GENERATE', 'SELF_CRITIQUE', 'HUMAN_REVIEW', 'IMPROVE', 'VALIDATE'],
    next_stage: null,
  });

  const res = sm.approveStage(db, ws, { stage: 'VALIDATE', note: 'ship it' }, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.state.current_phase, 'COMPLETE');
  assert.equal(res.state.current_stage, null);
  assert.equal(res.state.status, 'COMPLETED');
  assert.equal(res.state.pending_approval, false);

  // Nothing can start after completion.
  assert.equal(sm.startStage(db, ws, 'DISCOVER', NOW).ok, false);
});

test('full happy path: every stage, gates, mirror export, history', () => {
  const { ws, db } = setup();
  const ids = sm.STAGES.map((s) => s.id);

  for (const [i, id] of ids.slice(0, -1).entries()) {
    const start = sm.startStage(db, ws, id, NOW);
    assert.equal(start.ok, true, `start ${id}: ${start.error}`);
    const complete = sm.completeStage(db, ws, { stage: id, output: `${id} output`, exitCriteriaChecked: true }, NOW);
    assert.equal(complete.ok, true, `complete ${id}: ${complete.error}`);
    if (complete.state.pending_approval) {
      const approve = sm.approveStage(db, ws, { stage: id }, NOW);
      assert.equal(approve.ok, true, `approve ${id}: ${approve.error}`);
    }
  }

  // VALIDATE: the last stage, handled explicitly (final sign-off).
  const s = sm.getState(db);
  assert.equal(s.current_stage, 'VALIDATE');
  assert.equal(s.pending_approval, false);
  assert.equal(sm.startStage(db, ws, 'VALIDATE', NOW).ok, true);
  const vc = sm.completeStage(db, ws, { stage: 'VALIDATE', output: 'validation report', exitCriteriaChecked: true }, NOW);
  assert.equal(vc.ok, true);
  assert.equal(vc.state.pending_approval, true);
  const final = sm.approveStage(db, ws, { stage: 'VALIDATE' }, NOW);
  assert.equal(final.ok, true);
  assert.equal(final.state.current_phase, 'COMPLETE');

  // Mirror file exists and matches the state.
  const mirror = JSON.parse(readFileSync(join(ws, '00_MASTER', 'workflow-state.json'), 'utf8'));
  assert.equal(mirror.current_phase, 'COMPLETE');
  assert.equal(mirror.current_stage, null);

  // History recorded every transition.
  const rows = db.prepare('SELECT COUNT(*) AS n FROM stage_history').get();
  assert.ok(rows.n >= ids.length * 2);
});
