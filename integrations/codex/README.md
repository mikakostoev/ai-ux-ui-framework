# OpenAI Codex

## Connection

Codex stores MCP servers in the global config `~/.codex/config.toml`:

```toml
[mcp_servers.vibe-design]
command = "npx"
args = ["-y", "vibe-design", "mcp"]
env = { "VIBE_DESIGN_WORKSPACE" = "/absolute/path/to/your/project" }
```

Local development:

```toml
[mcp_servers.vibe-design]
command = "node"
args = ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"]
env = { "VIBE_DESIGN_WORKSPACE" = "/absolute/path/to/your/project" }
```

Codex does not guarantee cwd = project, so the project path is set explicitly
via `VIBE_DESIGN_WORKSPACE`. If the variable is not set, the server uses
its own cwd and takes workflow files from the package bundle.

## Scenario

In Codex: "Let's create a fitness application". The agent drives the process
through the `vibe-design` tools (status → stage instructions → execution →
`complete_stage`). Stages with a gate stop at `pending_approval` — the agent
tells the human and waits for explicit approval before `approve_stage`.
