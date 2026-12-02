# Proposal: sessions message only on a state change and live one ticket each

> **Status:** archived — 2026-12-02

## Why

In the first derived project, the week of 2026-11-25 reached 99% of the weekly plan: 61% of the
cost was re-reading long contexts and 58% of the turns were woken by another session's message.
A message to an idle session re-sends its whole context, and a long-lived dev or QA session
carries every past ticket into the next one. The derived project fixed both on 2026-12-01; the
template's `ticket-flow` still says nothing about either, so every project it seeds repeats them.

The owner's words, verbatim:

- 2026-12-02 (translated from Spanish): "I want you to implement Certifipago's token optimization
  first, before anything else"

## What changes

- `ticket-flow` gains rule 8: a session sends only the lines of § Messages, once per state
  change, with no acknowledgement, thanks, "going idle" or "are you done?" message; a dev, QA or
  CI/CD session works one ticket or release and is archived when it closes; the project layer
  names each role's model and effort, from `docs/model-selection.md` § Sessions.
- `ticket-flow` § Roles points at `docs/model-selection.md` for each role's model, effort and
  lifetime.
- `process-intake` asks each role's model, effort and lifetime, and its process template records
  them beside the sessions.
- `pnpm verify:skills` holds the rule and the pointer.

## Out of scope

- The docs, the standing rule and the output style the same pull request adds
  (`docs/model-selection.md`, `docs/code-quality-loop.md`, `AGENTS.md`, `docs/code-standards.md`
  §1.2): no living spec states them.
- `MODEL_MAP` for Codex and OpenCode: the derived project's version is still in QA.

## Affected specs

- `openspec/specs/harness/ticket-flow/spec.md`: added TICKET-37. TICKET-36 is taken by the open
  change `2026-11-26-ticket-flow-relayed-approval`.
