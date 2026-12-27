# Verify report: write-guard-bypass-deny

> **Verified:** 2026-12-27 at `04629a10`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| GUARD-12 | a rule file in a .claude folder | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits a rule file in a .claude folder, then the guard refuses and names the route that prompts" | green |
| GUARD-12 | the user-level settings | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits the user-level settings, then the guard refuses" | green |
| GUARD-12 | a rule file outside .claude, or a Bash write | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a rule file outside .claude or through Bash, then the guard asks" | green |
| GUARD-12 | a checkout inside .claude/worktrees | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits a rule file of a worktree under .claude/worktrees, then the guard asks" | green |
| GUARD-12 | any other mode | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given any mode but bypass, when the main session edits a rule file in a .claude folder, then the guard asks" | green |
| GUARD-12 | a file no rule names | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a file in .claude no rule names, then the guard says nothing" | green |
| GUARD-12 | the hook end to end | `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: in bypass mode an Edit into .claude is refused" | green |
| GUARD-13 | a stable policy | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy and an open approval, when the main session writes a listed rule file, then the guard asks and says approvals are off" | green |
| GUARD-13 | a stable policy end to end | `scripts/agent-harness/write-guard/claude-hook.approvals.test.mjs` › "END TO END: under a stable policy the hook asks about a listed rule file and says approvals are off" | green |
| GUARD-13 | a missing or unknown switch | `scripts/agent-harness/write-guard/policy.test.mjs` › "a policy with no approvals key, or an unknown value, reads as stable" | green |
| GUARD-13 | the committed policy | `scripts/agent-harness/write-guard/policy.test.mjs` › "the committed policy sets its approvals to one of the two modes" | green |
| GUARD-13 | a project made by init | `scripts/init-project.test.mjs` › "init sets the write guard of the new project to stable" | green |
| GUARD-01 | the main session writes a rule file | `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed" | green |
| GUARD-04 | an exact path | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval that lists a rule file, when the main session writes it, then the guard says nothing" | green |
| GUARD-04 | a narrow glob | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob, when a writer edits a rule file it matches, then the guard says nothing" | green |
| GUARD-04 | a Bash write of a listed file | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash edits a listed rule file in place, then the guard says nothing" | green |
| GUARD-04 | a rule file the approval does not list | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes a rule file it does not list, then the guard asks" | green |
| GUARD-04 | a surface agent outside its surface | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a surface agent writes a listed rule file outside its surface, then the guard refuses" | green |
| GUARD-04 | a stable policy | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy and an open approval, when the main session writes a listed rule file, then the guard asks and says approvals are off" | green |
| GUARD-05 | a file of the guard | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval that lists a file of the guard, when the main session writes it, then the guard asks and says no approval can cover it" | green |
| GUARD-05 | an approval record | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes an approval record, then the guard asks" | green |
| GUARD-05 | a folder of rule files removed whole | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob over a folder, when Bash removes the folder whole, then the guard asks" | green |
| GUARD-05 | an approval record written by Bash | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes an approval record, then the guard asks" | green |
| GUARD-05 | an approval record written by a writer agent | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a writer agent writes an approval record, then the guard asks" | green |
| GUARD-05 | a change folder built outside the checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a change folder built outside the checkout, when Bash copies, moves or pours it among the open changes, then the guard asks" | green |
| GUARD-05 | an archived change moved back | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an archived change, when Bash moves or copies it back among the open changes, then the guard asks" | green |
| GUARD-05 | an open change moved into the archive | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it to its own name in the archive, then the guard says nothing" | green |
| GUARD-05 | an open change moved into the archive under another name | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive under another name, then the guard asks" | green |
| GUARD-05 | an empty folder made | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given any policy, when Bash makes an empty change folder or rule folder, then the guard says nothing" | green |
| GUARD-05 | an empty .git made | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given any policy, when Bash makes a .git folder, then the guard asks, since even an empty one makes a checkout root" | green |
| GUARD-05 | a pattern that could name an approval record | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a pattern the guard cannot expand, when it could name an approval record, then the guard asks" | green |
| GUARD-05 | which folders hold a record | `scripts/agent-harness/write-guard/policy.test.mjs` › "an SDD change folder holds an approval record whatever the policy lists, the archive folder and the folders inside a change none" | green |
| GUARD-05 | the real policy | `scripts/agent-harness/write-guard/policy.test.mjs` › "the real policy marks every file of the guard as one no approval covers" | green |
| GUARD-09 | no approval in the checkout | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask with no approval names the record that would cover the file" | green |
| GUARD-09 | an open approval that does not list the file | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside an open approval names it and says it does not list the file" | green |
| GUARD-09 | a malformed approval | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside a malformed approval says why it grants nothing" | green |
| GUARD-09 | a pattern the guard cannot expand | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes a pattern the guard cannot expand, then the guard asks and says it cannot tell which rule files the call writes" | green |
| GUARD-09 | a stable policy | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy, when the guard asks, then its reason says approvals are off and names no record" | green |
| GUARD-11 | a record that grants | `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants prints what it grants and exits 0" | green |
| GUARD-11 | a record that grants nothing | `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants nothing prints why and exits 1" | green |
| GUARD-11 | a stable policy | `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record under a stable policy grants nothing and says approvals are off" | green |
| GUARD-12 | a checkout or a folder inside another | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when a checkout sits inside a .claude folder, or the folder below another, then the guard still refuses" | green |
| GUARD-12 | a call the guard cannot judge | `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the guard cannot judge a file tool call into .claude, then it refuses, and asks about any other" | green |
| GUARD-05 | the archive move of a held agent | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a read-only or a surface agent, when it moves an open change into the archive, then the guard refuses" | green |
| GUARD-05 | an archive move from a folder the guard cannot tell | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive from a folder or a tree the guard cannot tell, then the guard asks" | green |
| GUARD-05 | a move that is not the archive step | `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash gives its archive move an option, or moves what is no dated change, then the guard asks" | green |

## The live check (T1, 2026-12-07)

Each ask of the guard in three sessions running in `bypassPermissions` was crossed with the record
Claude Code writes for how the call was let through:

- 192 asks on Bash, and 169 on an Edit or Write outside a `.claude/` folder: each one reached a
  prompt, which the user granted once.
- 18 asks on an Edit or Write into a `.claude/` folder (a checkout's `.claude/skills/**` and the
  user-level `~/.claude/settings.json`): approved by the mode, with no prompt.
- A hook's deny blocked the call.

## The independent probe (2026-12-27)

An agent that had not built this change planted calls against its guard and main's. It found the
archive move exempt for held agents, for unknown folders, for other options and for a `.git`, and
three file-tool writes into `.claude/` still asked in bypass mode; each is a scenario above, fixed
at `04629a10`. Afterwards 6270 planted calls (five actors, Bash and PowerShell) differ from main's
guard only in the archive move and an empty `mkdir`.

## Gate

- `pnpm write-guard:test`: exit 0, 2026-12-26, 1953 of 1953, with `approvals` at `build`, and at
  `stable` in a copy outside git, where the nine cases that need a real checkout fail at either.
- `pnpm no-force:test`, `pnpm init-project:test` and ESLint over the changed scripts: exit 0, 2026-12-26.
- `pnpm validate`: not run on this machine. CI passed it at `9704f365`, before the probe; the pull
  request runs it again on the fix.

## Not verified

- `acceptEdits` and `auto`: no transcript showed a guard ask in either, so whether one approves an
  ask unseen is not known (`docs/harness.md` § 3f).
- The refusal in a live session in bypass mode after this change: proven by the real hook fed that
  payload, not by a session.
