# GLOBAL RULES

Binding rules for every stage of the AI-Driven UX/UI Framework.
These rules override any conflicting instruction in stage prompts.

## 1. State-Driven Execution

- The source of truth is the state in the SQLite database (`.state/workflow.db`).
- `00_MASTER/workflow-state.json` is an exported mirror, regenerated on every transition. Manual edits to it are ignored.
- Conversation history is never a source of truth about the workflow state.
- Before executing a stage, read the state: `node src/orchestrator.mjs state`.
- Never execute a stage that is not `current_stage` in the state.

## 2. Stage Contract Discipline

Every stage prompt defines the fixed contract:
`INPUT → OBJECTIVE → INSTRUCTIONS → OUTPUT → EXIT CRITERIA → APPROVAL → HANDOFF`.

- INPUT must be present before the stage starts. Missing input → stop and request clarification.
- OUTPUT fields are produced exactly as specified — nothing more, nothing less.
- EXIT CRITERIA are checked explicitly before completion; completion requires the `--exit-criteria-checked` flag.
- HANDOFF defines where outputs are saved and what must not happen next.

## 3. Results Are Saved to the Database

- Every stage output is saved to the database on completion:
  `node src/orchestrator.mjs complete --stage <STAGE> --output-file <path> --exit-criteria-checked`
- The database stores: current state, stage outputs per iteration, approvals, decisions, and the full transition history.
- Detailed deliverables are additionally saved as files under `04_ARTIFACTS/<stage>/`.
- Completion without a saved output is rejected by the state machine.

## 4. Human Approval Interface

- Stages marked `Requires human approval: YES` stop after completion with `pending_approval: true` and `status: COMPLETED`.
- The human issues decisions through the CLI interface only:
  - `node src/orchestrator.mjs approve --stage <STAGE> [--note "..."]`
  - `node src/orchestrator.mjs reject --stage <STAGE> --feedback "actionable items"`
- The AI never approves its own work, never assumes approval, and never treats silence as approval.
- Approval records are stored in the database and cannot be forged by stage execution.

## 5. Approved Decisions Are Immutable

- APPROVED decisions in the database and `03_PROJECT_DATA/design-decisions.md` cannot be changed.
- Changing an approved decision requires human permission and creates a SUPERSEDED record with the reason.
- Stage prompts may add PROPOSED decisions; only the human approves them.

## 6. Missing Information

- Never invent missing information.
- If required input is missing, stop the stage and request clarification.
- Unknowns are recorded explicitly as Open Questions / Assumptions — never presented as facts.

## 7. Failure Handling

- If exit criteria fail or approval is rejected: remain in the same stage, rework, `iteration` increases.
- If VALIDATE reports FAIL results: the only allowed backward transition is `validate-fail` → IMPROVE (iteration + 1). No other backward transition exists in the state machine.

## 8. File Management

| File | Writer | When |
| --- | --- | --- |
| `.state/workflow.db` | state machine | every transition (source of truth) |
| `00_MASTER/workflow-state.json` | state machine | every transition (exported mirror) |
| `03_PROJECT_DATA/change-log.md` | state machine | every transition (append-only) |
| `03_PROJECT_DATA/current-state.md` | AI + state machine | stage output summary; snapshot block is regenerated |
| `03_PROJECT_DATA/project-brief.md` | AI | DISCOVER and DEFINE outputs |
| `03_PROJECT_DATA/design-decisions.md` | AI | decisions with status PROPOSED / APPROVED / SUPERSEDED |
| `04_ARTIFACTS/<stage>/` | AI | detailed deliverables per stage |

## 9. Status Values

- `IDLE` — the current stage is ready but not started.
- `IN_PROGRESS` — the current stage is being executed.
- `COMPLETED` — outputs saved to the database; approval may be pending (`pending_approval: true`).
- Phase `COMPLETE` with `current_stage: null` — the workflow is finished.

## 10. Interfaces (the only ways to change state)

MCP tools (for AI agents — Claude Code, Codex, Pi):

```
get_project_status        # current state
get_framework_rules       # binding rules
get_stage_instructions    # stage contract of the current (or given) stage
start_stage               # guarded start of the current stage
complete_stage            # save output, check exit criteria (guarded)
approve_stage             # HUMAN decision (guarded)
reject_stage              # HUMAN decision with feedback (guarded)
validate_fail             # HUMAN decision: VALIDATE → IMPROVE (guarded)
get_history               # transition history
get_stage_outputs         # saved stage outputs
```

CLI (for humans and scripts):

```
node src/orchestrator.mjs state                              # current state
node src/orchestrator.mjs next                               # next action + dynamically load current stage prompt
node src/orchestrator.mjs stage-prompt --stage <STAGE>       # view any stage prompt (viewing is not executing)
node src/orchestrator.mjs start --stage <STAGE>              # guarded start of the current stage
node src/orchestrator.mjs complete --stage <STAGE> --output-file <path> --exit-criteria-checked
node src/orchestrator.mjs approve --stage <STAGE> [--note "..."]
node src/orchestrator.mjs reject --stage <STAGE> --feedback "..."
node src/orchestrator.mjs validate-fail --reason "..."
node src/orchestrator.mjs history                            # transition history
node src/orchestrator.mjs outputs [--stage <STAGE>]          # saved stage outputs
node src/cli/index.mjs init [dir]                            # scaffold the framework into a project
node src/cli/index.mjs mcp                                   # run the MCP server
```

Agents must never edit `00_MASTER/workflow-state.json` or `.state/` directly:
the JSON is an exported mirror, and the database is only written by the state machine.

## 11. Language

Framework documents are written in English. Product-specific content follows the language of the project brief.
