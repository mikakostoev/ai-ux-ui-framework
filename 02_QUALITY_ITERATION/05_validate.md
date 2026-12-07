# STAGE 12/12 — VALIDATE
Phase 02 — Quality & Iteration

## INPUT
- Approved IMPROVE outputs (database + `04_ARTIFACTS/11_improve/`)
- Success metrics and scope from DEFINE (`03_PROJECT_DATA/project-brief.md`)

## OBJECTIVE
Verify the final result against the success criteria.

## INSTRUCTIONS
- Check every success metric from DEFINE.
- Check every acceptance criterion from the review feedback.
- Verify against approved design decisions.
- Run final consistency and accessibility checks.
- Produce a PASS / FAIL verdict for each criterion, with evidence.

## OUTPUT
- Validation Report (criterion → verdict → evidence)

## EXIT CRITERIA
- Every criterion has a verdict with evidence.
- The report states an overall PASS or FAIL.

## TRANSITIONS
- Overall PASS → human approval completes the workflow.
- Overall FAIL → `node src/orchestrator.mjs validate-fail --reason "..."` returns to IMPROVE (iteration + 1). No other backward transition is allowed.

## APPROVAL
- Requires human approval: YES — final sign-off

## HANDOFF
- Save the report to `04_ARTIFACTS/12_validate/` and `03_PROJECT_DATA/current-state.md`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage VALIDATE --output-file <path> --exit-criteria-checked`
- Wait for human approval (PASS) or issue `validate-fail` (FAIL).
