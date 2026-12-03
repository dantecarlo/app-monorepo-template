# Verify report: qa-comment-check

> **Verified:** 2026-12-02 at `2fe509c0`

## Scenarios

| Requirement | Scenario                                    | Test                                                                                                                         | Result |
| ----------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------ |
| TICKET-38   | the checks step cites the comment rule      | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass"                                          | green  |
| TICKET-38   | a checks step that drops the comment rule   | `scripts/verify-skills.test.mjs` › "a qa-ticket whose checks step does not read the comments against their code is refused" | green  |
| TICKET-38   | a comment that disagrees with its code      | Not covered                                                                                                                  | n/a    |

## Gate

- `pnpm validate`: exit 0, 2026-12-02, run on the archive commit `4d8e7d08` (71 of 71 steps passed). The first run, before the archive, stopped at `report:spec-drift` (step 31) because the spec was behind its code; the archive cleared it.

## Not verified

- A comment that disagrees with its code: a QA session's reading of a diff has no runner; the structural check holds only that the step asks for it.
