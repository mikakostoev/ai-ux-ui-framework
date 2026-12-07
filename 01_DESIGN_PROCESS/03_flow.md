# STAGE 03/12 — FLOW
Phase 01 — Design Process

## INPUT
- Approved DEFINE output: problem statement, user goals, scope (database + `03_PROJECT_DATA/project-brief.md`)

## OBJECTIVE
Define how users achieve their goals in the product.

## INSTRUCTIONS
- For every approved user goal, define the primary user flow step by step.
- Identify entry points, exit points, and decision points.
- Cover alternative paths, error states, and empty states.
- Stay inside the approved scope.

## OUTPUT
- Core User Flows (step lists or diagrams)
- Entry / Exit Points
- Edge Cases
- Traceability: each flow ↔ user goal

## EXIT CRITERIA
- Every approved user goal has at least one flow.
- Every flow has an entry point and a defined outcome.
- Edge cases are identified, not ignored.

## APPROVAL
- Requires human approval: NO (auto-transition; reviewed at the WIREFRAME gate)

## HANDOFF
- Save flows to `04_ARTIFACTS/03_flow/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage FLOW --output-file <path> --exit-criteria-checked`
- The state machine advances to STRUCTURE automatically.
