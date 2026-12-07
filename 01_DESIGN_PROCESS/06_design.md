# STAGE 06/12 — DESIGN
Phase 01 — Design Process

## INPUT
- Approved WIREFRAME outputs (database + `04_ARTIFACTS/05_wireframe/`)
- Brand constraints and existing decisions (`03_PROJECT_DATA/design-decisions.md`)

## OBJECTIVE
Create the visual design on top of the approved wireframes.

## INSTRUCTIONS
- Define the visual language: color, typography, spacing, components (design tokens).
- Apply it to the approved wireframes.
- Do not restructure screens without permission — layout changes require a new PROPOSED decision.
- Ensure accessibility: contrast, font sizes, focus states.

## OUTPUT
- Design Tokens
- High-Fidelity Screens
- Component States

## EXIT CRITERIA
- Every approved wireframe has a designed version.
- Design tokens are defined and used consistently.
- Accessibility minimums are met.
- No new structure introduced without an approved decision.

## APPROVAL
- Requires human approval: YES

## HANDOFF
- Save to `04_ARTIFACTS/06_design/`; tokens and visual decisions → `03_PROJECT_DATA/design-decisions.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage DESIGN --output-file <path> --exit-criteria-checked`
- Do not execute Prototype automatically. Wait for human approval.
