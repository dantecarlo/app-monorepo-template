# Verify report: qa-comment-check

> **Verified:** 2026-12-02 at `2fe509c0`

## Scenarios

| Requirement | Scenario                                    | Test                                                                                                                         | Result |
| ----------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------ |
| TICKET-38   | the checks step cites the comment rule      | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass"                                          | green  |
| TICKET-38   | a checks step that drops the comment rule   | `scripts/verify-skills.test.mjs` › "a qa-ticket whose checks step does not read the comments against their code is refused" | green  |
| TICKET-38   | a comment that disagrees with its code      | Not covered                                                                                                                  | n/a    |

## Gate

- `pnpm validate`: exit PENDING, 2026-12-02.

## Not verified

- A comment that disagrees with its code: a QA session's reading of a diff has no runner; the structural check holds only that the step asks for it.
