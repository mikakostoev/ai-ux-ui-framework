# STAGE 07/12 — PROTOTYPE
Phase 01 — Design Process

## INPUT
- Approved DESIGN outputs: tokens, high-fidelity screens (database + `04_ARTIFACTS/06_design/`)

## OBJECTIVE
Build an interactive prototype of the core flows.

## INSTRUCTIONS
- Prototype the primary flows end-to-end with real interactions.
- Define transitions, micro-interactions, and responsive behavior.
- Cover the main edge cases identified in FLOW.
- Prototype only what was approved in DESIGN.

## OUTPUT
- Interactive Prototype
- Interaction Specification

## EXIT CRITERIA
- Primary flows can be walked end-to-end.
- All interactions are specified.
- Key states (empty, error, loading) are reachable.

## APPROVAL
- Requires human approval: YES — final gate of PHASE 01

## HANDOFF
- Save to `04_ARTIFACTS/07_prototype/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage PROTOTYPE --output-file <path> --exit-criteria-checked`
- Do not execute Generate automatically. Wait for human approval.
