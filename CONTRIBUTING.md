# Contributing

Thanks for your interest in Vibe Design. The project follows its own
principles — contributions must respect the state machine.

## Development setup

```bash
git clone https://github.com/mikakostoev/ai-ux-ui-framework.git
cd ai-ux-ui-framework
npm install
npm test
```

Requires Node.js >= 22.13 (the SQLite layer uses `node:sqlite`).

## Project rules

- **State changes go through the state machine only.** Never write to
  `workflow-state.json` or `.state/` directly in code; call the functions in
  `src/state-machine.mjs`.
- **Stage contracts are uniform.** Every stage prompt defines INPUT,
  OBJECTIVE, INSTRUCTIONS, OUTPUT, EXIT CRITERIA, APPROVAL, HANDOFF.
- **New stages** must be added to the ordered graph in
  `src/state-machine.mjs` (`STAGES`) together with a stage prompt file and
  a guard test.
- **New guards** need a test in `test/` proving that illegal transitions are
  rejected.

## What to work on

- Bug reports and fixes — use the issue templates
- More stage prompts or stricter exit criteria
- Support for additional agent platforms in `integrations/`
- HTTP transport for the MCP server (currently stdio)

## Pull requests

1. Fork and create a branch.
2. Keep changes focused; add or update tests.
3. Run `npm test` — all tests must pass.
4. Open a PR against `main` and describe what changed and why.
