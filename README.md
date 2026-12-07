# Vibe Design — AI-Driven UX/UI Framework

A state-driven workflow that orchestrates an AI agent through a complete
UX/UI design process: **12 stages, human approval gates, technically enforced
transitions**. The agent designs and thinks — the framework controls the
process.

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

## What you get

Start with one sentence — *"Let's create a fitness application"* — and the
framework takes you, stage by stage, to a validated design:

- **Discover → Define:** researched product brief, problem statement, measurable success metrics
- **Flow → Structure → Wireframe → Design → Prototype:** user flows, information architecture, wireframes, visual design, interactive prototype
- **Generate → Self-Critique → Human Review → Improve → Validate:** implementation-ready artifact, critically reviewed, human-approved, and validated against the metrics from Define

Along the way every output is saved to a local SQLite database, every key stage
waits for explicit human approval, and no stage can be skipped or executed out
of order — the state machine rejects illegal transitions, so the process cannot
drift. The result is a full design history: decisions, artifacts, approvals, and
validation evidence in one place.

Run `npm test` to see the enforcement in action.
