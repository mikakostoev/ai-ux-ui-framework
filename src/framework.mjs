// Service layer: a single entry point to the framework for every interface
// (CLI, MCP server). All state changes go through the state machine here —
// callers never touch the database or workflow-state.json directly.
import { resolve, join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import * as sm from './state-machine.mjs';

const PACKAGE_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));

// The workflow definition files (orchestrator, rules, stage prompts) are read
// from the workspace if the framework was initialized there; otherwise the
// bundled copies from the package are used.
function workflowRoot(workspaceDir) {
  return existsSync(join(workspaceDir, '00_MASTER', 'orchestrator.md'))
    ? workspaceDir
    : PACKAGE_DIR;
}

export function createFramework(workspaceDir) {
  const db = openDb(join(workspaceDir, '.state', 'workflow.db'));
  const root = workflowRoot(workspaceDir);
  const now = () => new Date().toISOString();

  sm.initDb(db, now());

  function readWorkflowFile(relPath) {
    const p = join(root, relPath);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  }

  return {
    workspaceDir,
    workflowRoot: root,
    db,
    stageIds: sm.STAGES.map((s) => s.id),

    status: () => sm.getState(db),

    readWorkflowFile,

    stagePrompt: (id) => {
      const meta = sm.stageMeta(id);
      return meta ? readWorkflowFile(meta.prompt) : null;
    },

    startStage: (stage) => sm.startStage(db, workspaceDir, stage, now()),
    completeStage: (args) => sm.completeStage(db, workspaceDir, args, now()),
    approveStage: (args) => sm.approveStage(db, workspaceDir, args, now()),
    rejectStage: (args) => sm.rejectStage(db, workspaceDir, args, now()),
    failValidate: (args) => sm.failValidate(db, workspaceDir, args, now()),

    history: (limit = 25) =>
      db.prepare('SELECT ts, stage, event, from_status, to_status, iteration, note FROM stage_history ORDER BY id DESC LIMIT ?').all(limit).reverse(),

    outputs: (stage) =>
      stage
        ? db.prepare('SELECT * FROM stage_outputs WHERE stage = ? ORDER BY id DESC').all(stage)
        : db.prepare('SELECT * FROM stage_outputs ORDER BY id DESC').all(),
  };
}
