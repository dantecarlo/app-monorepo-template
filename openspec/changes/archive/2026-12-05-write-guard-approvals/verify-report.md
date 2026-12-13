# Verify report: write-guard-approvals

> **Verified:** 2026-12-06 at `804b106a`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| GUARD-01 | the main session writes a rule file | `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed" | green |
| GUARD-02 | a read-only agent writes a rule file | `scripts/agent-harness/write-guard/decide.test.mjs` › "a read-only deny of a rule file cites the LAW and says to report the change" | green |
| GUARD-02 | a read-only agent writes an approved rule file | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval that lists a rule file, when a read-only agent writes it, then the guard refuses" | green |
| GUARD-03 | every cell of the decision table | `scripts/agent-harness/write-guard/decide.test.mjs` › "no cell of the table ever allows" | green |
| GUARD-03 | an unreadable policy | `scripts/agent-harness/write-guard/decide.test.mjs` › "an unreadable policy asks the main session and refuses a read-only agent" | green |
| GUARD-04 | an exact path | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval that lists a rule file, when the main session writes it, then the guard says nothing" | green |
| GUARD-04 | a narrow glob | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob, when a writer edits a rule file it matches, then the guard says nothing" | green |
| GUARD-04 | a Bash write of a listed file | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash edits a listed rule file in place, then the guard says nothing" | green |
| GUARD-04 | a rule file the approval does not list | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes a rule file it does not list, then the guard asks" | green |
| GUARD-04 | a surface agent outside its surface | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a surface agent writes a listed rule file outside its surface, then the guard refuses" | green |
| GUARD-05 | a file of the guard | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval that lists a file of the guard, when the main session writes it, then the guard asks and says no approval can cover it" | green |
| GUARD-05 | an approval record | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes an approval record, then the guard asks" | green |
| GUARD-05 | a folder of rule files removed whole | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob over a folder, when Bash removes the folder whole, then the guard asks" | green |
| GUARD-05 | the real policy | `scripts/agent-harness/write-guard/policy.test.mjs` › "the real policy marks every file of the guard as one no approval covers" | green |
| GUARD-05 | an approval record written by Bash | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes an approval record, then the guard asks" | green |
| GUARD-05 | an approval record written by a writer agent | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a writer agent writes an approval record, then the guard asks" | green |
| GUARD-05 | a change folder built outside the checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a change folder built outside the checkout, when Bash copies, moves or pours it among the open changes, then the guard asks" | green |
| GUARD-05 | an archived change moved back | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an archived change, when Bash moves or copies it back among the open changes, then the guard asks" | green |
| GUARD-05 | an open change moved into the archive | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive, then the guard asks, since its source is a change folder" | green |
| GUARD-05 | a pattern that could name an approval record | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a pattern the guard cannot expand, when it could name an approval record, then the guard asks" | green |
| GUARD-05 | which folders hold a record | `scripts/agent-harness/write-guard/policy.test.mjs` › "an SDD change folder holds an approval record whatever the policy lists, the archive folder and the folders inside a change none" | green |
| GUARD-06 | an archived change | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in an archived change, when the main session writes a file it lists, then the guard asks" | green |
| GUARD-06 | a proposal that is not open | `scripts/agent-harness/write-guard/approvals.test.mjs` › "an approval whose proposal is not open grants nothing" | green |
| GUARD-06 | another checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in another checkout, when the main session writes the same rule file here, then the guard asks" | green |
| GUARD-06 | a worktree nested under the checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in a worktree nested under the checkout, when the main session writes that worktree's rule file, then the guard says nothing" | green |
| GUARD-07 | not JSON | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record that is not JSON grants nothing and says why" | green |
| GUARD-07 | a record copied from another change | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record whose change names another folder grants nothing" | green |
| GUARD-07 | an unknown key | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record with an unknown key grants nothing" | green |
| GUARD-07 | a glob that starts with a wildcard | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles entry with a wildcard in its first segment makes the record grant nothing" | green |
| GUARD-07 | a glob that reaches a file of the guard | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles glob that reaches a file no approval covers makes the record grant nothing" | green |
| GUARD-07 | a glob that could reach a file of the guard | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles glob that could match a file no approval covers under any expansion makes the record grant nothing" | green |
| GUARD-08 | two approvals | `scripts/agent-harness/write-guard/approvals.test.mjs` › "two open approvals each grant only the files they list" | green |
| GUARD-08 | a broken approval beside a valid one | `scripts/agent-harness/write-guard/approvals.test.mjs` › "a malformed approval leaves a valid one beside it granting" | green |
| GUARD-09 | no approval in the checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask with no approval names the record that would cover the file" | green |
| GUARD-09 | an open approval that does not list the file | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside an open approval names it and says it does not list the file" | green |
| GUARD-09 | a malformed approval | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside a malformed approval says why it grants nothing" | green |
| GUARD-09 | a pattern the guard cannot expand | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes a pattern the guard cannot expand, then the guard asks and says it cannot tell which rule files the call writes" | green |
| GUARD-10 | only listed files named | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash runs an unknown program that names only listed rule files, then the guard says nothing" | green |
| GUARD-10 | a listed and an unlisted file named | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash runs an unknown program that names a listed and an unlisted rule file, then the guard asks about the unlisted one" | green |
| GUARD-11 | a record that grants | `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants prints what it grants and exits 0" | green |
| GUARD-11 | a record that grants nothing | `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants nothing prints why and exits 1" | green |

## Gate

- `node --test scripts/agent-harness/write-guard/*.test.mjs`: exit 0, 1839 of 1839 pass, 3.6 s, 2026-12-06, at `4ada1588`; after the review fix, exit 0, 1850 of 1850 pass, 2026-12-06, at `804b106a`, and the new tests were seen red first.
- `node --test scripts/prune-boundary.docs.test.mjs`: exit 0, 6 of 6 pass, 2026-12-06, after the archive folder was named in plain text in `docs/harness.md`.
- `node --test scripts/verify-specs.test.mjs`: exit 0, 46 of 46 pass; `verify-specs`, `report-spec-drift`, `report-doc-drift`, `verify-doc-paths`, `verify-maps`, `verify-english`, `verify-skills` and `verify-manifest-coverage`: each exit 0, 2026-12-06, and again after the review amendment.
- `pnpm validate`: not run here. The machine is shared and the brief keeps the full gate to CI, which runs it on the pull request.

## Not verified

- **Test first for the live host's disk reads.** `listFolders` and `readText` of `liveHost`
  (`scripts/agent-harness/write-guard/paths.mjs`) were written before the end-to-end test that
  drives them, `claude-hook.approvals.test.mjs`; the test then ran green against them and was
  never seen red.
- **The hook from the main checkout.** Claude Code runs the engine of `${CLAUDE_PROJECT_DIR}`, so
  no live session honours an approval until this merges; the end-to-end test runs the hook of
  this worktree against a scratch checkout.
- **A record a git command delivers** from a commit, a patch or the stash without naming its
  path (`merge`, `pull`, `rebase`, `cherry-pick`, `apply`, `stash pop` and the others the
  proposal's Out of scope lists) is not seen; no test covers it, since the guard does not claim
  it.
