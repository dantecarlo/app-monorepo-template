# Proposal: the write guard closes the `.claude/` hole of bypass mode, and a build or stable switch decides whether approvals count

> **Status:** archived — 2026-12-26

## Why

The write guard (`docs/harness.md` § 3f) protects a rule file by asking the human, and never
allows. This change was proposed on 2026-12-06 on the premise that Claude Code's
`bypassPermissions` mode approves every ask by itself, so no guard prompt ever reaches the owner.
**That premise was wrong.** The live check (T1, 2026-12-07) crossed each guard ask with the record
Claude Code writes for how the call was let through, across three sessions in
`bypassPermissions`. Every ask on Bash, and on an Edit or Write outside a `.claude/` folder, went to
a permission prompt and was granted once by the user: 192 Bash asks and 169 Edit or Write asks.
The only asks the mode approved with no prompt were the 18 Edits and Writes into a `.claude/`
folder: a checkout's `.claude/skills/**` and the user-level `~/.claude/settings.json`. A hook's
deny blocks in that mode. The evidence is the note write-guard-t1-live-check.md in the shared
notes folder of the template sessions, and it goes into this change's verify report.

So the hole is narrow: in `bypassPermissions` a file-tool write into `.claude/` that the guard asks
about goes through unseen. The owner also wants the approvals of #113 to be a phase of the
template, not its permanent state.

The owner's words, verbatim:

- 2026-12-06 22:36 Lima (translated from Spanish): "Go with option A". Option A turned every ask
  into a deny in bypass mode and added a terminal approve command. It was decided on the wrong
  premise above, and the re-scope below replaces it.
- 2026-12-07 (translated from Spanish), his answers to the three open questions, relayed by the
  template main session: Q1 "I approve it", Q2 "write it down in a list to do it next", Q3 "Yes".
  Q1's mode table is replaced by the re-scope; Q2 and Q3 stand (Out of scope, What changes 3).
- 2026-12-07 (translated from Spanish), the re-scope, relayed by the template main session: "The
  changes we are making now are exceptional, because what we need is an agile way to modify the
  harness for now. Later, once the app is in good shape, permission must be asked every time
  someone wants to touch the rules." And: "We should not even ask in init: if a change is needed,
  it always goes through the permission. Right now is when we do need agility, because we are
  adjusting things." The main session relayed the design he settled with it: deny the `.claude/`
  hole in bypass mode and keep every other ask; a build or stable switch in the guard's policy;
  a project made by `/init` is always stable; the archive move and an empty `mkdir` stay silent;
  and the terminal approve command goes, since writing `approval.json` already prompts him and
  that prompt is his approval.

## What changes

1. **The `.claude/` hole.** The Claude Code adapter reads `permission_mode` from the payload
   (code.claude.com/docs/en/hooks.md). In `bypassPermissions`, an Edit, Write or NotebookEdit of a
   file the guard would ask about, whose target sits in a `.claude/` folder (its path inside its
   checkout starts with `.claude/`, or it sits under the user-level `~/.claude/`), becomes a deny.
   Its reason keeps the ask's reason and names the route that does reach the owner: the same
   write through a Bash command, whose ask prompts in this mode, or a session outside bypass
   mode. A checkout under `.claude/worktrees/` is no `.claude/` target: its own paths are read
   from its own root. Every other ask stays an ask, in every mode; `dontAsk` already denies what
   would prompt.
2. **The build or stable switch.** `.agents/contracts/write-guard.json` gains `approvals`:
   - `build`: approval records are honoured, as #113 built them. The template sets `build` now.
   - `stable`: approval records are not read, and every rule-file write asks. A missing key, or
     any value other than `build`, reads as `stable`.
   The policy file is one no approval covers, so flipping the switch always asks the owner. The
   owner flips the template to `stable` later. A project made by `/init` is always
   `stable`: `scripts/init-project.mjs` writes it in place, as it writes the identity block of
   `.agents/harness.config.json`, and `/init` asks nothing about it. In `stable`, the ask's reason
   and `pnpm write-guard:approval` both say that approvals are off.
3. **Archive and `mkdir`.** A `git mv` or `mv` of `openspec/changes/<x>` to exactly
   `openspec/changes/archive/<x>` (or into the archive folder, which names `<x>`) is judged by both
   ends and says nothing: it ends a grant and plants none. A `mkdir` makes no file, so it says
   nothing either, whether of a change folder or of a folder that holds rule files (Q3). A move or
   copy back out of the archive, and a copy, pour or extraction into a change folder, still ask.
4. **No terminal approve command.** Writing `approval.json` already asks the owner, in every mode,
   since the record sits outside `.claude/`. That prompt is his approval, as #113 has it.
5. **Every rule ships with its agent path.** The deny's reason names the route that prompts. A
   wrong/right recipe for the `.claude/` deny and for the switch joins `docs/code-standards.md`
   § 21. The `sdd` skill says the record is honoured only while the policy is `build`.
   `docs/harness.md` § 3f and `openspec/README.md` § 3.2 describe the switch. The one-file check
   stays `pnpm write-guard:approval <path>`.

## Out of scope

- **Approval-record authenticity.** An agent can still write an `approval.json` from a script it
  writes and runs, which the guard does not read (`docs/harness.md` § 3f, Not covered). That
  gap, and the git commands that deliver a record without naming it, are the planned follow-up:
  its own SDD change, the next one after this (Q2). Under `stable` neither gap matters, since no
  record is read.
- **The git commands that deliver a record without naming it**: `merge`, `pull`, `rebase`,
  `cherry-pick`, `revert`, `am`, `apply`, `stash pop` and `stash apply`, `reset --hard`, a
  `checkout` or `switch` of another branch, `checkout-index`, `read-tree`, `submodule update`,
  `sparse-checkout`, and every other tree rewriter of
  `scripts/agent-harness/write-guard/writers.git.mjs`. They stay unchanged, for the same reason.
- **`acceptEdits` and `auto`.** T1 found no guard ask in either mode. The docs say a hook ask in
  `auto` reaches the prompt, and that `acceptEdits` still prompts on protected paths. This change
  keeps them asking. A later live check that shows one approving an ask unseen is its own change.
- **Runtimes other than Claude Code.** Codex's payload carries `permission_mode`; OpenCode's
  carries none. Codex already turns every ask into a deny, since it cannot ask (#110).
- **Switching a session's mode.** Nobody changes a session's permission mode for the owner; the
  guard only reads it.

## Rule files

- `.agents/contracts/write-guard.json`
- `scripts/agent-harness/write-guard/**`
- `.claude/skills/sdd/**`

## Affected specs

- `openspec/specs/harness/write-guard`: modified GUARD-01, GUARD-04, GUARD-05, GUARD-09 and
  GUARD-11; added GUARD-12 and GUARD-13

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
-->
