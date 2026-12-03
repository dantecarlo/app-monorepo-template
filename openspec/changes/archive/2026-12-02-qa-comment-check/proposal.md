# Proposal: QA reads every comment of a pull request against its code

> **Status:** archived — 2026-12-02

## Why

`docs/code-standards.md` §1.2 makes no comment the default. A comment that disagrees with its
code is fixed or deleted in the same change. Its §21 row names review as the only check, and
the code quality loop scores it as Q8 after the merge. No step before the merge reads a
comment against its code: `qa-ticket` runs the flows of the test plan and nothing else, so a
stale comment reaches the default branch unless a reviewer happens to read it. Certifipago
added the same check to its QA role when it adopted the rule.

The owner's words, verbatim:

- 2026-12-02 (translated from Spanish), relayed word for word by the Certifipago architect:
  "the comment rule, template has to be told so it adapts it"
- 2026-12-02 (translated from Spanish), in this session, confirming it: "I confirm both"

## What changes

- `qa-ticket` § Step 3 gains a check, run on every pull request whatever its area. Each comment
  the diff adds or keeps in a hunk it touches is read against the lines it describes
  (`docs/code-standards.md` §1.2). A comment that disagrees with its code, or only restates it,
  fails the check. QA moves the ticket to Changes requested and names each such comment by
  file and line, with what it said and what the code does.
- `scripts/verify-skills.mjs` holds `qa-ticket` § Step 3 to cite §1.2, with its test.
- The §1.2 review row of `docs/code-standards.md` §21 names `qa-ticket` as the review that reads
  it before the merge.

## Out of scope

- A check that compares what a comment claims with what its code does: none exists. The rule
  stays review, as its §21 row says.
- §1.2 itself, the Q8 score and the narrow lint `local/no-justifying-comment`: already in the
  template since #86.

## Affected specs

- `openspec/specs/harness/ticket-flow/spec.md`: adds TICKET-38.
