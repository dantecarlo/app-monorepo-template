# Proposal: the write guard and the no-force hook run in Codex CLI and OpenCode

> **Status:** archived — 2026-12-27

## Why

Codex CLI and OpenCode read `AGENTS.md` too, and neither ran the hooks that back its LAWs: an agent
there could edit a rule file or force a push with nothing to stop it. The design was decided as F66
of the plan (`docs/INIT_AND_HARNESS_PLAN.md`). The adapters were built and checked live on
2026-12-05, before the write guard had a living spec, so this change records their requirements
with the port to the rules of #114 and #115 and the fixes of a security review.

The owner's words, verbatim:

- 2026-11-19 (translated from Spanish): it must be "a centralized file usable by different harnesses"
- 2026-11-19 (translated from Spanish), the delivery chosen among those proposed: "Central, in stages",
  Claude Code first, then Codex, whose hooks refuse only, and OpenCode, each after a live test

## What changes

- harness/write-guard: one adapter per runtime and guard translates the runtime's call into the one
  the deciders read, and the verdict back. In Codex, which cannot ask, an ask is a refusal; in
  OpenCode it is a permission prompt.
- The Bash reader reads the files of a patch fed to `apply_patch`, in every runtime.
- What a shell or an interpreter is fed on stdin is read text by text, without its quotes, by both
  hooks in every runtime: the reader the patch needed is the one the shells already used.
- The wiring of both runtimes is generated from `.agents/hooks.json`, and it and the two configs that
  could switch a guard off are rule files no approval covers.

## Out of scope

- The process reaper in Codex and OpenCode: it is wired for Claude Code only (`docs/harness.md` § 3g).
- Copilot: no hook that blocks a call before it runs is known.
- What each runtime lets through on its own, listed in `docs/harness.md` § 3k.

## Rule files

- `.agents/contracts/write-guard.json`
- `.agents/hooks.json`
- `scripts/agent-harness/write-guard/**`
- `scripts/agent-harness/no-force/**`
- `template.manifest.json`

## Affected specs

- `openspec/specs/harness/write-guard/spec.md`: added GUARD-14, GUARD-15, GUARD-16 and GUARD-17
