# STAGE 09/12 — SELF-CRITIQUE
Phase 02 — Quality & Iteration

## INPUT
- GENERATE output (database + `04_ARTIFACTS/08_generate/`)
- Approved decisions (`03_PROJECT_DATA/design-decisions.md`) and success metrics from DEFINE

## OBJECTIVE
Find defects before the human sees the result.

## INSTRUCTIONS
- Review the generated output against approved decisions and success metrics.
- Check usability heuristics.
- Check accessibility.
- Check consistency (tokens, terminology, states).
- Rate every issue: BLOCKER / MAJOR / MINOR / NIT.

## OUTPUT
- Critique Report (issues with severity, location, rationale)

## EXIT CRITERIA
- Every artifact was reviewed.
- Every issue is rated and localized.
- No known BLOCKER is left unreported.

## APPROVAL
- Requires human approval: NO (auto-transition to HUMAN_REVIEW)

## HANDOFF
- Save the critique report to `04_ARTIFACTS/09_self-critique/`; summary → `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage SELF_CRITIQUE --output-file <path> --exit-criteria-checked`
- The state machine advances to HUMAN_REVIEW automatically.
