# Claude Code

## Connection

Option A — command (writes the config to the project):

```bash
cd <project>
claude mcp add --scope project vibe-design -- npx -y vibe-design mcp
```

Option B — `.mcp.json` file in the project root:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "npx",
      "args": ["-y", "vibe-design", "mcp"]
    }
  }
}
```

Local development (package not published) — use an absolute path:

```json
{
  "mcpServers": {
    "vibe-design": {
      "command": "node",
      "args": ["/absolute/path/to/AI-Driven_UXUI_Framework/src/mcp/server.mjs"]
    }
  }
}
```

The server starts with cwd = project root, so the framework reads
the project's workflow files and stores state in the project's `.state/workflow.db`.

## Scenario

The user opens Claude Code in the project folder and writes:

> Let's create a fitness application.

Claude calls `get_project_status`, gets the current stage (DISCOVER),
loads `get_stage_instructions`, executes the stage, and completes it via
`complete_stage`. For gates with approval, Claude stops and asks
the human: "DISCOVER is complete — approve?". Only after an explicit
instruction from the human does the agent call `approve_stage`, and the
State Machine moves the workflow to the next stage.
