# Vibe Design — AI-Driven UX/UI Framework

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/github/actions/workflow/status/mikakostoev/ai-ux-ui-framework/test.yml?label=tests)](https://github.com/mikakostoev/ai-ux-ui-framework/actions)
[![Node](https://img.shields.io/badge/node-%3E%3D22.13-green.svg)](package.json)

A state-driven workflow that orchestrates an AI agent through a complete UX/UI
design process: **12 stages, human approval gates, technically enforced
transitions**. The agent thinks and designs — the framework controls the
process.

> "Let's create a fitness application" → a validated design: flows,
> wireframes, visual design, prototype, and validation evidence — with every
> decision recorded and every key stage approved by a human.

## Why

LLMs drift: they skip steps, assume approvals, lose context between sessions.
Vibe Design fixes that with a **state machine**, not prompts. The workflow
state lives in a SQLite database; every transition passes through guards;
illegal moves (skipping a stage, starting Improve without an approved Human
Review, self-approving) are rejected technically.

## Features

- **12-stage workflow** in 2 phases: Discover → Define → Flow → Structure →
  Wireframe → Design → Prototype → Generate → Self-Critique → Human Review →
  Improve → Validate
- **State machine** (`src/state-machine.mjs`) — the only legal way to change
  state; never skip stages, never assume approval, never lose context
- **Human approval gates** — key stages stop at `pending_approval` and wait for
  an explicit decision
- **SQLite persistence** — outputs, approvals, decisions, and full transition
  history; `workflow-state.json` is just an exported mirror
- **MCP server** — connects Claude Code, OpenAI Codex, and Pi; the agent gets
  status, stage contracts, and guarded transitions as tools
- **Stage contracts** — every stage defines INPUT, INSTRUCTIONS, OUTPUT, EXIT
  CRITERIA, and HANDOFF
- **CLI** — `vibe-design init` scaffolds the workflow into any project

## Install

```bash
git clone https://github.com/mikakostoev/ai-ux-ui-framework.git
cd ai-ux-ui-framework
npm install
npm link              # exposes the `vibe-design` CLI
```

Then scaffold the workflow into your project:

```bash
cd /path/to/your/project
vibe-design init      # copies workflow files, AGENT.md, agent configs
```

## Connect your AI agent

`vibe-design init` creates `.mcp.json` (Claude Code) and `.pi/mcp.json` (Pi):

```bash
claude mcp add --scope project vibe-design -- node /path/to/repo/src/mcp/server.mjs
```

For Codex, add to `~/.codex/config.toml`:

```toml
[mcp_servers.vibe-design]
command = "node"
args = ["/path/to/repo/src/mcp/server.mjs"]
env = { "VIBE_DESIGN_WORKSPACE" = "/path/to/your/project" }
```

Once published to npm, the same connections use `npx -y vibe-design mcp`.
See `integrations/` for details.

## How it works

The agent and the framework talk through MCP tools:

1. `get_project_status` — the agent reads the current state
2. `get_stage_instructions` — the stage contract is loaded dynamically
3. The agent executes the stage and writes artifacts to `04_ARTIFACTS/`
4. `complete_stage` — the result is saved to the database; the state machine
   checks the exit criteria
5. Gated stages set `pending_approval: true`; the human approves via
   `approve_stage` (the agent never approves its own work)
6. The next stage begins only after the state machine allows the transition

## What you get

Starting from one sentence, the framework takes you stage by stage to a
validated design:

- **Discover → Define:** researched product brief, problem statement,
  measurable success metrics
- **Flow → Structure → Wireframe → Design → Prototype:** user flows,
  information architecture, wireframes, visual design, interactive prototype
- **Generate → Self-Critique → Human Review → Improve → Validate:**
  implementation-ready artifact, critically reviewed, human-approved, and
  validated against the metrics from Define

Every output is saved to a local SQLite database, every key stage waits for
explicit human approval, and no stage can be skipped or executed out of order.
The result is a complete design history: decisions, artifacts, approvals, and
validation evidence in one place.

## Repository structure

```
00_MASTER/              orchestrator, global rules, workflow state
01_DESIGN_PROCESS/      stage prompts 01–07 (contracts)
02_QUALITY_ITERATION/   stage prompts 08–12 (contracts)
03_PROJECT_DATA/        project brief, decisions, current state, change log
04_ARTIFACTS/           detailed stage deliverables
src/                    state machine, SQLite layer, CLI, MCP server, scaffold
integrations/           agent platform configs (Claude Code, Codex, Pi)
test/                   guard tests + MCP integration test
```

## Testing

```bash
npm test
```

9 tests prove the enforcement: skipping stages is rejected, approval gates
block transitions, Improve cannot start without an approved Human Review, and
`validate-fail` is the only backward transition. One test drives the real MCP
server over stdio, exactly like an AI agent would.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The workflow itself is the rule:
state changes go through the state machine only.

## License

[MIT](LICENSE)
