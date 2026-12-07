#!/usr/bin/env node
// Orchestrator controller + CLI.
// - Loads stage prompts dynamically.
// - Runs every transition through the state machine (the only legal way to change state).
// - Provides the human approval interface (approve / reject / validate-fail).
import { resolve, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openDb } from './db.mjs';
import * as sm from './state-machine.mjs';

const WORKSPACE = resolve(process.cwd());
const DB_PATH = join(WORKSPACE, '.state', 'workflow.db');

const USAGE = `
AI-Driven UX/UI Framework — Orchestrator CLI

Usage: node src/orchestrator.mjs <command> [options]

Commands:
  state                                  Show the current workflow state
  next                                   Show next action + dynamically load the current stage prompt
  stage-prompt --stage <STAGE>           View any stage prompt (viewing is not executing)
  start --stage <STAGE>                  Start the current stage (guarded)
  complete --stage <STAGE>               Save stage output to the database (guarded)
           --output-file <path> | --output "<text>"
           --exit-criteria-checked
  approve --stage <STAGE> [--note "..."] Human approval (guarded)
  reject --stage <STAGE> --feedback "..."Human rejection with actionable feedback (guarded)
  validate-fail --reason "..."           VALIDATE failed → back to IMPROVE, iteration + 1 (guarded)
  history [--limit N]                    Transition history from the database
  outputs [--stage <STAGE>]              Saved stage outputs from the database
`;

function arg(args, name) {
  const i = args.indexOf(name);
  return i !== -1 && i + 1 < args.length ? args[i + 1] : undefined;
}
function hasFlag(args, name) { return args.includes(name); }
function nowIso() { return new Date().toISOString(); }

function printResult(res) {
  if (!res.ok) {
    console.error('\nREJECTED BY STATE MACHINE');
    console.error(res.error);
    process.exitCode = 1;
    return false;
  }
  console.log('\nSTATE UPDATED:');
  console.log(JSON.stringify(res.state, null, 2));
  return true;
}

function loadStagePrompt(id) {
  const meta = sm.stageMeta(id);
  if (!meta) {
    console.error(`Unknown stage: ${id}. Known stages: ${sm.STAGES.map((s) => s.id).join(', ')}`);
    process.exitCode = 1;
    return;
  }
  const path = join(WORKSPACE, meta.prompt);
  console.log(`\n--- STAGE PROMPT (${meta.prompt}) ---\n`);
  console.log(readFileSync(path, 'utf8'));
}

function banner(s) {
  console.log(`framework:          ${s.framework}`);
  console.log(`current_phase:      ${s.current_phase}`);
  console.log(`current_stage:      ${s.current_stage ?? '(none — workflow complete)'}`);
  console.log(`status:             ${s.status}`);
  console.log(`completed_stages:   ${s.completed_stages.join(', ') || '(none)'}`);
  console.log(`pending_approval:   ${s.pending_approval}`);
  console.log(`iteration:          ${s.iteration}`);
  console.log(`next_stage:         ${s.next_stage ?? '(none)'}`);
  console.log(`next_action:        ${s.next_action}`);
}

export function runCli(argv) {
const [cmd, ...rest] = argv;
const db = openDb(DB_PATH);
sm.initDb(db, nowIso());

switch (cmd) {
  case 'state': {
    const s = sm.getState(db);
    banner(s);
    break;
  }

  case 'next': {
    const s = sm.getState(db);
    banner(s);
    if (s.pending_approval) {
      console.log('\n⛔ AWAITING HUMAN APPROVAL. Run:');
      console.log(`   node src/orchestrator.mjs approve --stage ${s.current_stage}`);
      console.log(`   node src/orchestrator.mjs reject --stage ${s.current_stage} --feedback "..."`);
      break;
    }
    if (s.current_stage) loadStagePrompt(s.current_stage);
    break;
  }

  case 'stage-prompt': {
    const stage = arg(rest, '--stage');
    if (!stage) { console.error('Usage: node src/orchestrator.mjs stage-prompt --stage <STAGE>'); process.exitCode = 1; break; }
    loadStagePrompt(stage);
    break;
  }

  case 'start': {
    const stage = arg(rest, '--stage');
    if (!stage) { console.error('Usage: node src/orchestrator.mjs start --stage <STAGE>'); process.exitCode = 1; break; }
    printResult(sm.startStage(db, WORKSPACE, stage, nowIso()));
    break;
  }

  case 'complete': {
    const stage = arg(rest, '--stage');
    const file = arg(rest, '--output-file');
    const text = arg(rest, '--output');
    const checked = hasFlag(rest, '--exit-criteria-checked');
    if (!stage || (!file && text === undefined) || !checked) {
      console.error('Usage: node src/orchestrator.mjs complete --stage <STAGE> --output-file <path>|--output "<text>" --exit-criteria-checked');
      process.exitCode = 1;
      break;
    }
    const output = file ? readFileSync(resolve(WORKSPACE, file), 'utf8') : text;
    printResult(sm.completeStage(db, WORKSPACE, { stage, output, exitCriteriaChecked: true }, nowIso()));
    break;
  }

  case 'approve': {
    const stage = arg(rest, '--stage');
    const note = arg(rest, '--note');
    if (!stage) { console.error('Usage: node src/orchestrator.mjs approve --stage <STAGE> [--note "..."]'); process.exitCode = 1; break; }
    printResult(sm.approveStage(db, WORKSPACE, { stage, note }, nowIso()));
    break;
  }

  case 'reject': {
    const stage = arg(rest, '--stage');
    const feedback = arg(rest, '--feedback');
    if (!stage || !feedback) { console.error('Usage: node src/orchestrator.mjs reject --stage <STAGE> --feedback "..."'); process.exitCode = 1; break; }
    printResult(sm.rejectStage(db, WORKSPACE, { stage, feedback }, nowIso()));
    break;
  }

  case 'validate-fail': {
    const reason = arg(rest, '--reason');
    if (!reason) { console.error('Usage: node src/orchestrator.mjs validate-fail --reason "..."'); process.exitCode = 1; break; }
    printResult(sm.failValidate(db, WORKSPACE, { reason }, nowIso()));
    break;
  }

  case 'history': {
    const limit = Number(arg(rest, '--limit') ?? 25);
    const rows = db.prepare('SELECT ts, stage, event, from_status, to_status, iteration, note FROM stage_history ORDER BY id DESC LIMIT ?').all(limit);
    for (const r of rows.reverse()) {
      const t = r.from_status && r.to_status ? ` (${r.from_status} → ${r.to_status})` : '';
      console.log(`[${r.ts}] ${r.stage ?? '-'} | ${r.event}${t} | iter ${r.iteration} | ${r.note}`);
    }
    if (rows.length === 0) console.log('(no transitions yet)');
    break;
  }

  case 'outputs': {
    const stage = arg(rest, '--stage');
    const rows = stage
      ? db.prepare('SELECT * FROM stage_outputs WHERE stage = ? ORDER BY id DESC').all(stage)
      : db.prepare('SELECT * FROM stage_outputs ORDER BY id DESC').all();
    for (const r of rows) {
      console.log(`--- ${r.stage} (iteration ${r.iteration}, saved ${r.saved_at}, exit criteria checked: ${r.exit_criteria_checked ? 'yes' : 'no'}) ---`);
      console.log(r.output);
    }
    if (rows.length === 0) console.log('(no outputs saved yet)');
    break;
  }

  default:
    console.log(USAGE);
    break;
  }
}

// Run as a CLI when executed directly; importable as a module otherwise.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}
