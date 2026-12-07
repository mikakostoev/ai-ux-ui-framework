# Integrations

Vibe Design connects to AI agents as an MCP server (`vibe-design`).
The agent designs and thinks; the framework manages the process.

## Common agent workflow loop

1. `get_project_status` — the agent requests the current state
2. The framework returns the state (stage, status, approval)
3. `get_stage_instructions` — the agent gets the contract for the current stage
4. The agent executes the stage (artifacts → `04_ARTIFACTS/`)
5. `complete_stage` — the agent passes the result to the framework
6. The State Machine checks the completion conditions (output + exit criteria)
7. The State Machine records completion and `pending_approval`
8. After human approval (`approve_stage`), the next stage begins

## Iron rule

An agent **cannot** change `workflow-state.json` or `.state/` directly.
Any state change goes only through the MCP tools and State Machine guards.
`workflow-state.json` is an exported mirror of the database, which is
overwritten on every transition.

## Tools

`get_project_status`, `get_framework_rules`, `get_stage_instructions`,
`start_stage`, `complete_stage`, `approve_stage`, `reject_stage`,
`validate_fail`, `get_history`, `get_stage_outputs`.

## Platforms

| Folder | Host | Config |
| --- | --- | --- |
| `claude-code/` | Claude Code | `.mcp.json` in the project root |
| `codex/` | OpenAI Codex | `~/.codex/config.toml` (global) |
| `pi/` | Pi | `.pi/mcp.json` in the project root |

Two ways to connect:

- **Published package:** `npx -y vibe-design mcp`
- **Local development:** `node <path>/src/mcp/server.mjs` (the server reads
  workflow files from the project's cwd; state is stored in `.state/workflow.db`)
