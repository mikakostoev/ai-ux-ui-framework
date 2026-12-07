# STAGE 05/12 — WIREFRAME
Phase 01 — Design Process

## INPUT
- STRUCTURE outputs: sitemap, navigation model (database + `04_ARTIFACTS/04_structure/`)
- FLOW outputs: user flows and edge cases

## OBJECTIVE
Define the layout of every key screen without visual design.

## INSTRUCTIONS
- Wireframe every screen required by the approved flows.
- Define layout zones, hierarchy, and component placement.
- Annotate interactions and states (default, empty, error, loading).
- Stay low-fidelity: no colors, no final typography.
- Mark content priorities.

## OUTPUT
- Wireframes for all key screens
- Annotations
- Screen Inventory

## EXIT CRITERIA
- Every screen of every flow is wireframed.
- Navigation between screens is covered.
- Empty and error states are present.

## APPROVAL
- Requires human approval: YES

## HANDOFF
- Save to `04_ARTIFACTS/05_wireframe/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage WIREFRAME --output-file <path> --exit-criteria-checked`
- Do not execute Design automatically. Wait for human approval.
