# Tasks: doc-drift

Each task is built test first. Until T8, the new scripts are run directly (`node --test <file>`);
T8 gives them their `package.json` scripts and gate steps, after the docs are in step, so no
commit leaves the gate red for a reason this change introduced.

- [x] T1 — the anchor reader and the git measurement shared out of `scripts/report-spec-drift.mjs` (its tests stay green), `scripts/doc-drift.detect.mjs` and `scripts/report-doc-drift.mjs` with `--touched-by`, and their cases · Requirements: DOCDRIFT-01, DOCDRIFT-02, DOCDRIFT-03, DOCDRIFT-04 · Commit: f701b98
- [x] T2 — `scripts/doc-paths.detect.mjs` and `scripts/verify-doc-paths.mjs`: backticked paths and `path:line` ranges of the docs, `AGENTS.md`, `README.md`, the skills and the living specs, and their cases · Requirements: DOCDRIFT-07 · Commit: fcfd818
- [x] T3 — the registry: a generator names its `documents`, a document absent from the tree is skipped, the screen-templates generator moves onto it; the `table`, `tree` and `frontmatter` renderers · Requirements: DOCDRIFT-05, TMPL-07 · Commit: 2345e76
- [x] T4 — the skills, agents and gate steps generators, and the markers where those lists are held by hand today (`docs/maps/global-map.md`, `docs/harness.md`) · Requirements: DOCDRIFT-06 · Commit: 9a9e02d
- [x] T5 — the ticket flow: `dev-ticket` § Step 7, `qa-ticket` § Step 5, `ticket-flow` § Ready to merge (four conditions), and the structural check with its cases in `scripts/verify-skills.mjs` · Requirements: TICKET-39, TICKET-11 · Commit: 7b83d71
- [x] T6 — sync of every doc in scope, part one: its `Governs` and `Verified against the code` lines, each at the narrowest paths, and its prose re-read against those paths · Requirements: none · Commit: db008a7
- [x] T7 — sync, part two: every cited path and line corrected, in the docs and in the living specs, until `node scripts/verify-doc-paths.mjs` exits 0, a citation of a downstream-only path written as a placeholder, and each hand-kept listing a source can generate replaced by a block; a listing with no source is named in the verify report · Requirements: none · Commit: 8a82665
- [x] T8 — the four gate steps and their `package.json` scripts, the manifest claims of the new files, the global map rows, `docs/harness.md` and the § 21 rows of `docs/code-standards.md`, `openspec/README.md` (the rows of § 4 and the § 5 row that said no gate reads a spec's paths; the `DOCDRIFT` row of § 2.1 is written at archive, with the spec it links), and the parity row for the downstream copy · Requirements: DOCDRIFT-08 · Commit: f8318be
- [x] T9 — re-verification after the last code change: each doc whose governed files this change moved is re-read against them, and its `Verified against the code` line moves to the commit that holds the gates · Requirements: none · Commit: 5ab9d92
- [x] T10 — DOCDRIFT-09 and the revision of DOCDRIFT-06 and DOCDRIFT-07 in the delta, the proposal's part 6 and the owner's words · Requirements: none · Commit: dd49913
- [x] T11 — a citation in a `SKILL.md` resolves from the root or from the skill's own folder, the vendored exclusion removed; the adaptation note of `archify` names upstream's files as upstream's, and `.claude/skills-lock.json` follows its new text · Requirements: DOCDRIFT-07 · Commit: b4ffb82
- [x] T12 — the inventories write one block per owner, each inside its owner's region, with the markers in the docs · Requirements: DOCDRIFT-06 · Commit: 51a0e91
- [x] T13 — every passage of a doc in scope that cites a capability's files sits in that capability's region, split where a sentence cites two owners · Requirements: DOCDRIFT-09 · Commit: 3365e8d
- [x] T14 — `scripts/prune-boundary.docs.test.mjs`: each capability pruned in turn, the cited paths and the inventory blocks of what remains checked · Requirements: DOCDRIFT-09 · Commit: 35c5eff

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it.
-->
