# AI-Driven UX/UI Framework

You are working inside the AI-Driven UX/UI Framework.

## Bootstrap (read in this order)

1. `00_MASTER/global-rules.md` — binding rules of operation
2. `00_MASTER/orchestrator.md` — your role as the workflow controller
3. `00_MASTER/workflow-state.json` — current state snapshot

## Operation

- Execute only the stage in `current_stage` of the state. Never plan or execute future stages.
- Load the current stage prompt dynamically: `node src/orchestrator.mjs next`
- Run every transition through the CLI (`node src/orchestrator.mjs <command>`):
  `state` / `next` / `stage-prompt` / `start` / `complete` / `approve` / `reject` / `validate-fail` / `history` / `outputs`
- Human approval happens only through the CLI approve/reject interface.
- The state machine enforces the sequence technically: invalid transitions are rejected, not discussed.

The workflow is state-driven, not memory-driven.
