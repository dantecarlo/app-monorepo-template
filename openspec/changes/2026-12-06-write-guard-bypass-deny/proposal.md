# Proposal: the write guard refuses where an ask would be approved unseen

> **Status:** open

## Why

The write guard (`docs/harness.md` § 3f) protects a rule file by asking the human, and never
allows. In Claude Code's `bypassPermissions` mode an ask is approved by the runtime itself and no
prompt reaches the owner, so every rule-file write the guard asks about goes through unseen: on
2026-12-05 the rule files of #108 were written without one prompt, and the owner's own sessions
run in that mode (their user-level settings hold `"defaultMode": "bypassPermissions"`). The hook's
payload names the session's mode (`permission_mode`, `docs/INIT_AND_HARNESS_PLAN.md` L42), so the
guard can tell when its ask would be approved by nobody.

The owner's words, verbatim:

- 2026-12-06 22:36 Lima (translated from Spanish): "Go with option A", in answer to option A as
  the template main session described it to him and relayed it on 2026-12-06: in
  `bypassPermissions`, and in any mode that approves an ask by itself, the guard turns every ask
  into a deny whose reason names the way forward, and everything else stays free (code, tests,
  docs, git, pushes); only the rule files no open approval covers, and the approval record
  itself, are blocked; the owner approves a change once by running `pnpm write-guard:approve
  <change>` in his own terminal, which reads the rule files the change declares, prints them,
  asks y/N and writes `approval.json`, and the guard refuses that command to every agent; an
  archive move from `openspec/changes/<x>` to exactly the archive's `<x>` is read by both its ends
  and let through unasked, while a pour into an open change still asks; a live check confirms,
  before the merge, that a hook's deny blocks in an interactive Claude Desktop session in bypass
  mode; every rule ships with its agent path (a deny message that names the fix, a wrong/right
  recipe in `docs/code-standards.md`, the `sdd` skill, a one-file check); and the proposal names
  that a change to a file no approval covers needs a session outside bypass mode.

## What changes

1. **The mode decides ask or deny.** The Claude Code adapter reads `permission_mode` from the
   payload (code.claude.com/docs/en/hooks.md, its values; permission-modes.md). It asks, as today,
   in `default`, `plan` and `auto`, where the hooks docs say a PreToolUse ask reaches the
   permission prompt. In `acceptEdits`, `dontAsk` and `bypassPermissions`, and when the field is
   missing or holds a value the guard does not know, every ask becomes a deny, for every actor (Q1).
   A mode the live check shows puts the prompt before the owner moves back to ask. Its reason
   keeps the ask's reason (the file, its rule, the approval that would cover it) and adds the way
   forward: stop, tell the orchestrator, and the owner runs `pnpm write-guard:approve <change>`
   for an approvable file, or does the write from a session outside bypass mode for a file no
   approval covers. A call the guard says nothing about stays free in every mode.
2. **What a deny can reach.** Only what the guard asks about today: a rule file no open approval
   covers, an approval record, a file or folder of GUARD-05, and the change-folder writes #113
   holds. Code, tests, docs, `git` and pushes that name no rule path are untouched.
3. **The owner's approval, once per change.** `pnpm write-guard:approve <change>` reads the
   `## Rule files` section of `openspec/changes/<change>/proposal.md` (the shape the sdd skill
   already writes), refuses a change that is not open or a list the record would reject, prints
   the list, asks y/N on the terminal, and on `y` writes `approval.json` (`approvedBy` from the
   git user name, `date` today, `words` naming the command and the answer) and prints what it
   grants, as `pnpm write-guard:approval` does. It refuses to run without a terminal on stdin.
4. **The command is the owner's alone.** The guard refuses to every agent, in every mode, a Bash
   or PowerShell command that runs it under any spelling it reads: `pnpm write-guard:approve`,
   `pnpm run`, `npm run`, `node` on its script.
5. **The archive move is let through.** A `git mv` or `mv` whose source is
   `openspec/changes/<x>` and whose destination is exactly `openspec/changes/archive/<x>` (or the
   archive folder, which names `<x>`) is judged by both ends and says nothing, since it ends a
   grant and plants none. This replaces #113's "the archive step asks once", which under this
   change would refuse every archive in bypass mode. A move or copy back out of the archive, and
   a pour, copy or extraction into a change folder, still ask, so they are refused in bypass.
6. **An empty folder is no write of a file.** `mkdir` of a change folder, or of any folder that
   holds rule files, makes no file, so the guard says nothing about it (Q3); the archive folder
   is already let through. Without this, every `mkdir` of a change folder and every `mkdir -p`
   before an approved write would be refused in bypass mode.
7. **Every rule ships with its agent path.** The deny's reason names the fix; a wrong/right
   recipe joins `docs/code-standards.md` § 21; the `sdd` skill's step 8 becomes "tell the
   orchestrator, and the owner runs `pnpm write-guard:approve <change>` after his yes", and the
   skill never writes the record; `pnpm write-guard:approval <path>` stays the one-file check;
   `docs/harness.md` § 3f and `openspec/README.md` § 3.2 describe both commands.
8. **The live check, first.** Before any code, as decision 34 asks of a guard, in an interactive
   Claude Desktop session: whether a hook ask reaches a prompt in `bypassPermissions` and in
   `acceptEdits`, for Bash and for Edit apart (on 2026-12-07 a Bash ask the guard raised because
   it could not read a heredoc held a `bypassPermissions` session at a prompt the owner answered);
   whether a hook deny blocks in `bypassPermissions`; and whether `auto` prompts. The results, with
   their evidence, go in the verify report and settle the mode table of item 1.

**The consequence the owner accepts.** A change to a file no approval covers (the guard's engine
and policy, its hook settings, `.agents/hooks.json`, the no-force hook) can never be pre-approved,
so in bypass mode it is always refused: it needs a session outside bypass mode, where the guard
asks and the owner answers. This change itself is one: its engine files are refused in bypass
mode once it merges, and are written now only because the main checkout still runs the guard
that asks.

## Out of scope

- **A record an agent writes through a script it runs.** The guard does not read the inside of a
  script (`docs/harness.md` § 3f, Not covered), so an agent in bypass mode can still write an
  `approval.json` from a script file, or run the approve command under a terminal it fakes. Only
  the record's authenticity closes that, and it is the planned follow-up: its own SDD change, the
  next one after this (Q2).
- **The git commands that deliver a record without naming it**: `merge`, `pull`, `rebase`,
  `cherry-pick`, `revert`, `am`, `apply`, `stash pop` and `stash apply`, `reset --hard`, a
  `checkout` or `switch` of another branch, `checkout-index`, `read-tree`, `submodule update`,
  `sparse-checkout`, and every other tree rewriter of
  `scripts/agent-harness/write-guard/writers.git.mjs`. They stay unchanged, for the same reason.
- **Runtimes other than Claude Code.** The Codex and OpenCode adapters of #110 read no permission
  mode; how each one approves an ask is their own change.
- **Switching a session's mode.** Nobody changes a session's permission mode for the owner; the
  guard only reads it.

## Rule files

- `scripts/agent-harness/write-guard/**`
- `.claude/skills/sdd/**`

## Affected specs

- `openspec/specs/harness/write-guard`: modified GUARD-01 and GUARD-05; added GUARD-12, GUARD-13
  and GUARD-14

## Answers

The owner answered the three open questions on 2026-12-07 (translated from Spanish), relayed by the
template main session, which recorded the mode table of Q1 with him:

- **Q1 — Which modes deny?** "I approve it": ask in `default`, `plan` and `auto`; deny in
  `acceptEdits`, `dontAsk` and `bypassPermissions`, and for a missing or unknown mode; the live
  check (What changes 8) runs first, and a mode it shows puts the prompt before the owner moves
  back to ask.
- **Q2 — Record authenticity now or later?** "write it down in a list to do it next": the
  authenticity of approval records is its own SDD change, the next one after this.
- **Q3 — May `mkdir` stay silent?** "Yes": an empty `mkdir` stays silent (What changes 6).

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
-->
