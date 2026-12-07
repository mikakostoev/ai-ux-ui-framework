# STAGE 10/12 — HUMAN REVIEW
Phase 02 — Quality & Iteration

## INPUT
- Critique report (`04_ARTIFACTS/09_self-critique/`) and all artifacts of the current iteration

## OBJECTIVE
Collect structured human feedback.

## INSTRUCTIONS
- Present artifacts and the critique report to the human.
- Collect feedback as actionable items with severity.
- Clarify vague feedback until it is actionable.
- Never interpret silence or ambiguity as approval.

## OUTPUT
- Consolidated Review Feedback (actionable items)

## EXIT CRITERIA
- The human gave an explicit verdict: approve, or a list of required changes.
- Every feedback item is actionable.

## APPROVAL
- Requires human approval: YES — the human IS the approver.
  The stage cannot be completed without explicit human input.

## HANDOFF
- Save feedback to `04_ARTIFACTS/10_human-review/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage HUMAN_REVIEW --output-file <path> --exit-criteria-checked`
- IMPROVE cannot start without human approval of HUMAN_REVIEW — enforced by the state machine.
