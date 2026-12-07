# STAGE 08/12 — GENERATE
Phase 02 — Quality & Iteration

## INPUT
- Approved PROTOTYPE and interaction specification (database + `04_ARTIFACTS/07_prototype/`)

## OBJECTIVE
Produce the final implementation-ready deliverable.

## INSTRUCTIONS
- Generate the implementation artifact (code, high-fidelity assets) 1:1 from the approved prototype.
- Introduce no new design decisions.
- Preserve tokens, content, and behavior from the prototype.

## OUTPUT
- Implementation-Ready Deliverable

## EXIT CRITERIA
- The deliverable matches the approved prototype 1:1.
- No new design decisions were introduced.
- The deliverable runs/builds without errors.

## APPROVAL
- Requires human approval: NO (auto-transition to SELF_CRITIQUE)

## HANDOFF
- Save to `04_ARTIFACTS/08_generate/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage GENERATE --output-file <path> --exit-criteria-checked`
- The state machine advances to SELF_CRITIQUE automatically.
