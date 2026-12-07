# STAGE 04/12 — STRUCTURE
Phase 01 — Design Process

## INPUT
- FLOW outputs: user flows, entry/exit points, edge cases (database + `04_ARTIFACTS/03_flow/`)

## OBJECTIVE
Define the information architecture that supports the flows.

## INSTRUCTIONS
- Inventory all content and features required by the flows.
- Group them into a navigation model.
- Produce a sitemap.
- Name sections with consistent terminology.
- Verify every flow is supported by the structure.

## OUTPUT
- Content Inventory
- Sitemap
- Navigation Model
- Terminology

## EXIT CRITERIA
- Every flow step maps to a structure node.
- No orphan content or dead ends.
- Labels are consistent.

## APPROVAL
- Requires human approval: NO (auto-transition; reviewed at the WIREFRAME gate)

## HANDOFF
- Save to `04_ARTIFACTS/04_structure/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage STRUCTURE --output-file <path> --exit-criteria-checked`
- The state machine advances to WIREFRAME automatically.
