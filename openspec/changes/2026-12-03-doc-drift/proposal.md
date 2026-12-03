# Proposal: documentation that cannot drift from the code

> **Status:** open

## Why

The living specs cannot drift silently: each names the paths it governs and the commit it was
verified at, and `pnpm report:spec-drift` fails the gate when governed code moves past it. The 26
Markdown files under `docs/` have no such anchor. They cite about 1,850 repository paths in
backticks, hold hand-kept folder trees, file tables and skill and agent lists, and only one of
them is read by any check: `scripts/verify-maps.mjs` checks that the paths of
`docs/maps/global-map.md` exist, and nothing checks a `path:line`. A doc that says a file lives
where it no longer does, or lists a skill that was renamed, passes `pnpm validate` today.
`docs:generate:check` (TMPL-07) proves the model for the one table that is generated, but it holds
a single catalog, and the next documents to generate, the `src/` trees of
`docs/architecture/web.md` and `mobile.md`, wait for a registry that is general.

The owner's words, verbatim:

- 2026-12-03 (translated from Spanish): "together with rules and linter for everything, and
  documentation that is updated with every closed ticket?"
- 2026-12-03 (translated from Spanish): "I approve it all, and also start the services work and
  the rest the Arquitecto has been advancing, so we leave a solid base"

The owner approved this doc-drift plan earlier that day as its own SDD change; the five parts
below are the ones approved. On the proposal, the owner then said (2026-12-03, translated from
Spanish): "yes, I approve it", and decided the two open questions as the session recommended:
the ADRs and the audits stay out of the anchor and of the cited-path check, and the living specs
join the cited-path check.

## What changes

1. **Every doc in scope declares what it governs and when it was verified.** The same two header
   lines a living spec has, `> **Governs:**` with backticked paths and
   `> **Verified against the code:** <date> at \`<sha>\``, join the docs under `docs/`, read by
   one anchor reader shared with the specs. The scope is decided with evidence in `design.md`:
   `docs/**` joins, except `docs/audits/**` (dated snapshots that describe the past on purpose),
   `docs/decisions/**` (an ADR records a decision at its date and is superseded, never edited)
   and the screen-map template (a file a project fills in); `AGENTS.md`, `README.md`, every
   `SKILL.md` and the living specs join the cited-path check (part 4) but not the anchor (a spec
   has its own), because their governed paths would be the whole repository
   and the report would list them behind on every change.
2. **`pnpm report:doc-drift`**, modelled on `scripts/report-spec-drift.mjs`, lists each doc with a
   file under its governed paths that differs from its verified commit, committed or not, and
   fails the gate until each is synced; a project made from the template is measured from its
   birth, as the specs are. `--touched-by <ref>` narrows the list to the docs the diff against
   `<ref>` touches, which is what the ticket flow asks (part 5).
3. **Generated inventories between markers.** `scripts/docs-generate.mjs` keeps its marker
   grammar, and its registry becomes general: a generator names every document it writes into, so
   one source can fill blocks in several documents, and shared renderers (a folder tree, a table,
   a frontmatter reader) sit beside it. Three generators land with it: the skill list, the agent
   list and the gate step list, each written between markers in the doc that holds the listing
   today. The next change adds the generator of the `src/` trees from
   `.agents/contracts/layers.json` as one more registry entry, and writes no engine code.
4. **`pnpm verify:doc-paths`.** Every backticked repository path in `docs/**` (audits and ADRs
   excepted), `AGENTS.md`, `README.md`, every `SKILL.md` and every living spec exists, and every `path:line` or `path:a-b` is inside the file.
   It is a step of the gate.
5. **The ticket flow enforces it.** `dev-ticket` does not move a ticket to Ready for QA, and
   `qa-ticket` does not move it to Ready to merge, while
   `pnpm report:doc-drift --touched-by origin/<base>` lists a doc the ticket's diff touches. Then
   the docs are synced once, as the last tasks of this change: every doc in scope gets its anchor,
   the paths that no longer exist are corrected, and each listing a source can generate is
   generated.

## Out of scope

- Whether a doc says what the code does: no gate reads a sentence, so that stays with an agent
  re-reading the doc, as `sync` does for a spec (`openspec/README.md` § 4.1). The report lists
  what may have drifted, never what is wrong.
- The archived changes as a target of the cited-path check: they are history. The ADRs and the
  audits are out of it too, the owner's decision of 2026-12-03 (`design.md`): an ADR is superseded
  by a new one, never edited, so checking its paths would force rewriting it when the code moves.
- Markdown link targets (`[text](path)`): `verify:maps` reads them for the global map only; the
  new check reads backticks.
- Generating the `src/` trees and `.agents/contracts/layers.json`: the next change.
- Editing `scripts/verify-maps.mjs`: its check (A) overlaps the new one for the global map and
  stays as it is.
- The Certifipago parity row: the change lands in the template, and the downstream copy follows
  `docs/propagation.md`.

## Affected specs

- `openspec/specs/harness/doc-drift` (new, prefix `DOCDRIFT`): added DOCDRIFT-01 to DOCDRIFT-08
- `openspec/specs/harness/ticket-flow`: added TICKET-39; modified TICKET-11
- `openspec/specs/harness/screen-templates`: modified TMPL-07

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
-->
