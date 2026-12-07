// State machine for the AI-Driven UX/UI Framework.
// The only legal way to change the workflow state. Every transition is guarded,
// recorded in the database, and mirrored to workflow-state.json and change-log.md.
import { writeFileSync, appendFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

export const FRAMEWORK = 'AI-Driven UX/UI';

// Ordered stage graph. requires_approval = the stage stops after completion
// and waits for a human decision through the CLI interface.
export const STAGES = [
  { id: 'DISCOVER',     phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/01_discover.md',     requires_approval: true },
  { id: 'DEFINE',       phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/02_define.md',       requires_approval: true },
  { id: 'FLOW',         phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/03_flow.md',         requires_approval: false },
  { id: 'STRUCTURE',    phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/04_structure.md',    requires_approval: false },
  { id: 'WIREFRAME',    phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/05_wireframe.md',    requires_approval: true },
  { id: 'DESIGN',       phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/06_design.md',       requires_approval: true },
  { id: 'PROTOTYPE',    phase: 'DESIGN_PROCESS',   prompt: '01_DESIGN_PROCESS/07_prototype.md',    requires_approval: true },
  { id: 'GENERATE',     phase: 'QUALITY_ITERATION', prompt: '02_QUALITY_ITERATION/01_generate.md',  requires_approval: false },
  { id: 'SELF_CRITIQUE',phase: 'QUALITY_ITERATION', prompt: '02_QUALITY_ITERATION/02_self-critique.md', requires_approval: false },
  { id: 'HUMAN_REVIEW', phase: 'QUALITY_ITERATION', prompt: '02_QUALITY_ITERATION/03_human-review.md', requires_approval: true },
  { id: 'IMPROVE',      phase: 'QUALITY_ITERATION', prompt: '02_QUALITY_ITERATION/04_improve.md',  requires_approval: true },
  { id: 'VALIDATE',     phase: 'QUALITY_ITERATION', prompt: '02_QUALITY_ITERATION/05_validate.md', requires_approval: true },
];

const BY_ID = new Map(STAGES.map((s) => [s.id, s]));
const INDEX = new Map(STAGES.map((s, i) => [s.id, i]));

export function stageMeta(id) { return BY_ID.get(id) ?? null; }
export function nextStageOf(id) {
  const i = INDEX.get(id);
  return i != null && i + 1 < STAGES.length ? STAGES[i + 1].id : null;
}
export function prevStageOf(id) {
  const i = INDEX.get(id);
  return i != null && i > 0 ? STAGES[i - 1].id : null;
}

export function getInitialState(now) {
  return {
    framework: FRAMEWORK,
    current_phase: 'DESIGN_PROCESS',
    current_stage: 'DISCOVER',
    status: 'IDLE',
    completed_stages: [],
    pending_approval: false,
    approved_decisions: [],
    next_stage: 'DEFINE',
    next_action: 'Load stage prompt 01_DESIGN_PROCESS/01_discover.md and run `node src/orchestrator.mjs start --stage DISCOVER`',
    iteration: 0,
    updated_at: now,
  };
}

export function ok(state) { return { ok: true, state }; }
export function fail(error, state) { return { ok: false, error, state }; }

export function initDb(db, now) {
  const row = db.prepare('SELECT id FROM state WHERE id = 1').get();
  if (!row) {
    const s = getInitialState(now);
    db.prepare(
      'INSERT INTO state (id, current_phase, current_stage, status, completed_stages, pending_approval, approved_decisions, next_stage, next_action, iteration, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(s.current_phase, s.current_stage, s.status, JSON.stringify(s.completed_stages),
      s.pending_approval ? 1 : 0, JSON.stringify(s.approved_decisions), s.next_stage, s.next_action, s.iteration, s.updated_at);
  }
}

export function getState(db) {
  const row = db.prepare('SELECT * FROM state WHERE id = 1').get();
  if (!row) return null;
  return {
    framework: FRAMEWORK,
    current_phase: row.current_phase,
    current_stage: row.current_stage,
    status: row.status,
    completed_stages: JSON.parse(row.completed_stages),
    pending_approval: !!row.pending_approval,
    approved_decisions: JSON.parse(row.approved_decisions),
    next_stage: row.next_stage,
    next_action: row.next_action,
    iteration: row.iteration,
    updated_at: row.updated_at,
  };
}

export function hasApproval(db, stage) {
  const row = db.prepare(
    'SELECT COUNT(*) AS n FROM approvals WHERE stage = ? AND decision = ?'
  ).get(stage, 'APPROVED');
  return row.n > 0;
}

// Persist the state: database row, history event, JSON mirror, change-log, snapshot block.
export function saveState(db, workspaceDir, state, event) {
  db.prepare(
    `UPDATE state SET current_phase = ?, current_stage = ?, status = ?, completed_stages = ?,
     pending_approval = ?, approved_decisions = ?, next_stage = ?, next_action = ?, iteration = ?, updated_at = ?
     WHERE id = 1`
  ).run(state.current_phase, state.current_stage, state.status, JSON.stringify(state.completed_stages),
    state.pending_approval ? 1 : 0, JSON.stringify(state.approved_decisions),
    state.next_stage, state.next_action, state.iteration, state.updated_at);

  db.prepare(
    'INSERT INTO stage_history (ts, stage, event, from_status, to_status, iteration, note) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(state.updated_at, event.stage ?? null, event.event, event.from ?? null, event.to ?? null, state.iteration, event.note ?? '');

  exportMirror(workspaceDir, state, event);
}

function exportMirror(workspaceDir, state, event) {
  const jsonPath = join(workspaceDir, '00_MASTER', 'workflow-state.json');
  mkdirSync(dirname(jsonPath), { recursive: true });
  writeFileSync(jsonPath, JSON.stringify(state, null, 2) + '\n');

  const logPath = join(workspaceDir, '03_PROJECT_DATA', 'change-log.md');
  mkdirSync(dirname(logPath), { recursive: true });
  const transition = event.from && event.to ? ` (${event.from} → ${event.to})` : '';
  const line = `[${state.updated_at}] ${event.stage ?? '-'} | ${event.event}${transition} | ${event.note ?? ''}\n`;
  appendFileSync(logPath, line);

  const csPath = join(workspaceDir, '03_PROJECT_DATA', 'current-state.md');
  if (existsSync(csPath)) {
    let content = readFileSync(csPath, 'utf8');
    const snapshot = '<!-- STATE:SNAPSHOT -->\n```json\n' + JSON.stringify(state, null, 2) + '\n```\n<!-- /STATE:SNAPSHOT -->';
    const re = /<!-- STATE:SNAPSHOT -->[\s\S]*?<!-- \/STATE:SNAPSHOT -->/;
    content = re.test(content) ? content.replace(re, snapshot) : snapshot + '\n\n' + content;
    writeFileSync(csPath, content);
  }
}

// Guarded transitions -------------------------------------------------------

export function startStage(db, workspaceDir, stage, now) {
  let s = getState(db);
  if (!s) return fail('State is not initialized. Run initDb first.');
  if (s.current_phase === 'COMPLETE') return fail('The workflow is complete. No further stages can be started.', s);
  if (stage !== s.current_stage) {
    return fail(`Cannot start ${stage}: it is not the current active stage (current: ${s.current_stage}). Stages are never skipped.`, s);
  }
  if (s.pending_approval) {
    return fail(`Cannot start ${stage}: human approval for ${s.current_stage} is pending.`, s);
  }
  if (s.status !== 'IDLE') {
    return fail(`Cannot start ${stage}: expected status IDLE, got ${s.status}.`, s);
  }
  const prev = prevStageOf(stage);
  if (prev && !s.completed_stages.includes(prev)) {
    return fail(`Cannot start ${stage}: prerequisite stage ${prev} is not completed.`, s);
  }
  if (stage === 'IMPROVE' && !hasApproval(db, 'HUMAN_REVIEW')) {
    return fail('HARD GUARD: IMPROVE cannot start without an APPROVED HUMAN_REVIEW record in the database.', s);
  }
  const next = { ...s, status: 'IN_PROGRESS', next_action: `Execute ${stage} per its stage prompt; save outputs and run complete`, updated_at: now };
  saveState(db, workspaceDir, next, { stage, event: 'START', from: 'IDLE', to: 'IN_PROGRESS', note: `Stage ${stage} started (iteration ${s.iteration})` });
  return ok(next);
}

export function completeStage(db, workspaceDir, { stage, output, exitCriteriaChecked }, now) {
  let s = getState(db);
  if (!s) return fail('State is not initialized.', s);
  if (stage !== s.current_stage) {
    return fail(`Cannot complete ${stage}: the current active stage is ${s.current_stage}.`, s);
  }
  if (s.status !== 'IN_PROGRESS') {
    return fail(`Cannot complete ${stage}: expected status IN_PROGRESS, got ${s.status}.`, s);
  }
  if (!output || !String(output).trim()) {
    return fail('Cannot complete: stage output is required. Results must be saved to the database.', s);
  }
  if (exitCriteriaChecked !== true) {
    return fail('Cannot complete: Exit Criteria must be explicitly checked (--exit-criteria-checked).', s);
  }
  db.prepare(
    'INSERT INTO stage_outputs (stage, iteration, output, exit_criteria_checked, saved_at) VALUES (?, ?, ?, 1, ?)'
  ).run(stage, s.iteration, output, now);

  const meta = stageMeta(stage);
  const completed = [...new Set([...s.completed_stages, stage])];
  const nextStage = nextStageOf(stage);
  let next;

  if (meta.requires_approval) {
    next = {
      ...s, status: 'COMPLETED', completed_stages: completed, pending_approval: true,
      next_stage: nextStage, next_action: `Await human approval for ${stage}`,
      updated_at: now,
    };
  } else {
    next = {
      ...s,
      status: nextStage ? 'IDLE' : 'COMPLETED',
      completed_stages: completed,
      pending_approval: false,
      current_stage: nextStage,
      next_stage: nextStage ? nextStageOf(nextStage) : null,
      next_action: nextStage ? `Start ${nextStage}` : 'Workflow complete',
      updated_at: now,
    };
  }
  saveState(db, workspaceDir, next, { stage, event: 'COMPLETE', from: 'IN_PROGRESS', to: next.status, note: `Output saved to database (${output.length} chars)` });
  return ok(next);
}

export function approveStage(db, workspaceDir, { stage, note }, now) {
  let s = getState(db);
  if (!s) return fail('State is not initialized.', s);
  if (stage !== s.current_stage) {
    return fail(`Cannot approve ${stage}: the current active stage is ${s.current_stage}.`, s);
  }
  if (!s.pending_approval) {
    return fail(`Cannot approve ${stage}: no approval is pending.`, s);
  }
  if (s.status !== 'COMPLETED') {
    return fail(`Cannot approve ${stage}: expected status COMPLETED, got ${s.status}.`, s);
  }
  db.prepare(
    'INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)'
  ).run(stage, s.iteration, 'APPROVED', note ?? '', now);

  if (stage === 'VALIDATE') {
    const next = {
      ...s, current_phase: 'COMPLETE', current_stage: null, status: 'COMPLETED',
      pending_approval: false, next_stage: null,
      next_action: 'Workflow finished: final result approved by the human.',
      updated_at: now,
    };
    saveState(db, workspaceDir, next, { stage, event: 'APPROVE', from: 'COMPLETED', to: 'COMPLETED', note: 'Final sign-off. Workflow complete.' });
    return ok(next);
  }
  const nextStage = nextStageOf(stage);
  const next = {
    ...s, current_stage: nextStage, status: 'IDLE', pending_approval: false,
    next_stage: nextStageOf(nextStage), next_action: `Start ${nextStage}`,
    updated_at: now,
  };
  saveState(db, workspaceDir, next, { stage, event: 'APPROVE', from: 'COMPLETED', to: 'IDLE', note: `${stage} approved by human. Advanced to ${nextStage}.` });
  return ok(next);
}

export function rejectStage(db, workspaceDir, { stage, feedback }, now) {
  let s = getState(db);
  if (!s) return fail('State is not initialized.', s);
  if (stage !== s.current_stage) {
    return fail(`Cannot reject ${stage}: the current active stage is ${s.current_stage}.`, s);
  }
  if (!s.pending_approval) {
    return fail(`Cannot reject ${stage}: no approval is pending.`, s);
  }
  if (!feedback || !String(feedback).trim()) {
    return fail('Rejection requires --feedback with actionable items.', s);
  }
  db.prepare(
    'INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)'
  ).run(stage, s.iteration, 'REJECTED', feedback, now);

  const next = {
    ...s, status: 'IN_PROGRESS', pending_approval: false,
    completed_stages: s.completed_stages.filter((x) => x !== stage),
    iteration: s.iteration + 1,
    next_action: `Rework ${stage} according to the rejection feedback`,
    updated_at: now,
  };
  saveState(db, workspaceDir, next, { stage, event: 'REJECT', from: 'COMPLETED', to: 'IN_PROGRESS', note: 'Human rejected the stage output; rework required.' });
  return ok(next);
}

// The ONLY allowed backward transition in the workflow:
// VALIDATE (overall FAIL) → IMPROVE, iteration + 1.
export function failValidate(db, workspaceDir, { reason }, now) {
  let s = getState(db);
  if (!s) return fail('State is not initialized.', s);
  if (s.current_stage !== 'VALIDATE') {
    return fail('validate-fail is only allowed when VALIDATE is the current stage.', s);
  }
  if (s.status !== 'COMPLETED') {
    return fail(`validate-fail requires VALIDATE to be COMPLETED (status: ${s.status}).`, s);
  }
  if (!reason || !String(reason).trim()) {
    return fail('validate-fail requires --reason.', s);
  }
  db.prepare(
    'INSERT INTO approvals (stage, iteration, decision, feedback, decided_at) VALUES (?, ?, ?, ?, ?)'
  ).run('VALIDATE', s.iteration, 'REJECTED', reason, now);

  const next = {
    ...s, current_stage: 'IMPROVE', status: 'IDLE', pending_approval: false,
    completed_stages: s.completed_stages.filter((x) => x !== 'VALIDATE' && x !== 'IMPROVE'),
    next_stage: 'VALIDATE', iteration: s.iteration + 1,
    next_action: 'Start IMPROVE: fix the validation failures',
    updated_at: now,
  };
  saveState(db, workspaceDir, next, { stage: 'VALIDATE', event: 'VALIDATE_FAIL', from: 'COMPLETED', to: 'IDLE', note: `Validation failed: ${reason}` });
  return ok(next);
}
