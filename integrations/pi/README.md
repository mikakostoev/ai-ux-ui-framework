# Pi

## Connection

The `.pi/mcp.json` file in the project root (or `pi mcp add`):

```json
{
  "$schema": "https://pi.dev/schemas/mcp.schema.json",
  "mcpServers": {
    "vibe-design": {
      "command": "npx",
      "args": ["-y", "vibe-design", "mcp"],
      "cwd": ".",
      "description": "Vibe Design: state-driven UX/UI workflow (12 stages, human approval gates)"
    }
  }
}
```

Local development:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "node",
      "args": ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"],
      "cwd": "."
    }
  }
}
```

Quick connection check: `pi mcp list` — the server should appear with
status connected and a list of tools (`mcp__vibe-design__*`).

## Scenario

In a Pi session: "Let's create a fitness application". The agent starts with
`get_project_status` and then follows the loop: instructions for the current
stage → execution → `complete_stage` → on `pending_approval` it stops and
asks the human. Approval/rejection goes through the same tools only after an
explicit instruction from the human; all transitions are checked by the State
Machine.
