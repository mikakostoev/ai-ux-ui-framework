# STAGE 02/12 — DEFINE
Phase 01 — Design Process

## INPUT
- Approved DISCOVER output (database + `03_PROJECT_DATA/project-brief.md`)
- Open Questions and Assumptions from DISCOVER

## OBJECTIVE
Turn Discover findings into a precise problem statement and measurable success criteria.

## INSTRUCTIONS
- Formulate the core problem in one clear sentence.
- Define target users and their primary goals.
- Define measurable success criteria (metrics and targets).
- Define scope: in-scope / out-of-scope.
- List constraints: technical, business, time, resources.
- Identify key risks.
- Resolve open questions where possible; escalate the rest to the human.

## OUTPUT
- Problem Statement
- Success Metrics
- User Goals
- Scope (In / Out)
- Constraints
- Risks
- Escalated Questions

## EXIT CRITERIA
- Problem statement is specific and non-ambiguous.
- Every success metric is measurable.
- Scope boundaries are explicit.
- Every open question is resolved or explicitly escalated.

## APPROVAL
- Requires human approval: YES

## HANDOFF
- Update `03_PROJECT_DATA/project-brief.md`; record decisions in `03_PROJECT_DATA/design-decisions.md`.
- Detailed notes → `04_ARTIFACTS/02_define/`.
- Complete the stage:
  `node src/orchestrator.mjs complete --stage DEFINE --output-file <path> --exit-criteria-checked`
- Do not execute Flow automatically. Wait for human approval.
