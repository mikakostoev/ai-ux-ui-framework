# AI-Driven UX/UI Framework (Vibe Design)

You are working inside the AI-Driven UX/UI Framework. It can be driven two ways:
through the Vibe Design MCP server (recommended for AI agents) or through the CLI.

## Bootstrap (read in this order)

1. `00_MASTER/global-rules.md` — binding rules of operation
2. `00_MASTER/orchestrator.md` — the controller: architecture and workflow
3. `00_MASTER/workflow-state.json` — current state snapshot (exported mirror of the database)

## Operation via MCP (Claude Code / Codex / Pi)

The agent connects through the `vibe-design` MCP server (`src/mcp/server.mjs`).
Tools: `get_project_status`, `get_framework_rules`, `get_stage_instructions`,
`start_stage`, `complete_stage`, `approve_stage`, `reject_stage`,
`validate_fail`, `get_history`, `get_stage_outputs`.

- Execute only the stage in `current_stage` of the state. Never plan or execute future stages.
- Load the current stage prompt: `get_stage_instructions`.
- Save outputs: `complete_stage` with `exit_criteria_confirmed: true`.
- Human approval happens only through `approve_stage` / `reject_stage` — and only when the human explicitly instructed it.
- NEVER edit `00_MASTER/workflow-state.json` or `.state/` directly. Every state change goes through the MCP tools and the state machine guards.

## Operation via CLI

`node src/cli/index.mjs <command>` — `state` / `next` / `stage-prompt` / `start` / `complete` / `approve` / `reject` / `validate-fail` / `history` / `outputs` / `init` / `mcp`

## Init in a user project

```
npx vibe-design init [dir]    # scaffold workflow files, AGENT.md, .mcp.json, .pi/mcp.json
```

## Architecture

- `src/state-machine.mjs` — enforces the sequence technically (guards, approvals, hard rules)
- `src/db.mjs` — SQLite: state, outputs, approvals, decisions, history
- `src/orchestrator.mjs` — CLI controller logic
- `src/framework.mjs` — service layer shared by CLI and MCP server
- `src/mcp/server.mjs` — MCP server for AI agents
- `src/scaffold.mjs` — `vibe-design init` project scaffolding
- `integrations/` — agent platform configs (claude-code, codex, pi)

The workflow is state-driven, not memory-driven.
