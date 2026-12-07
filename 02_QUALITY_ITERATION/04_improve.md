# STAGE 11/12 — IMPROVE
Phase 02 — Quality & Iteration

## INPUT
- Approved HUMAN_REVIEW feedback (database + `04_ARTIFACTS/10_human-review/`)
- The artifacts the feedback refers to

## OBJECTIVE
Fix every accepted issue without introducing new ones.

## INSTRUCTIONS
- Address feedback items in severity order.
- Record for every item: what changed and why.
- Re-check affected flows after fixes.
- Do not change anything that was not in the feedback.

## OUTPUT
- Revised Artifacts
- Issue Resolution Log

## EXIT CRITERIA
- Every accepted item is resolved or explicitly deferred with a reason.
- No regression in previously working flows.
- No unrequested changes.

## APPROVAL
- Requires human approval: YES

## HARD GUARD
- The state machine forbids starting IMPROVE unless HUMAN_REVIEW has an APPROVED record in the database.

## HANDOFF
- Save revised artifacts to `04_ARTIFACTS/11_improve/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage IMPROVE --output-file <path> --exit-criteria-checked`
- Do not execute Validate automatically. Wait for human approval.
