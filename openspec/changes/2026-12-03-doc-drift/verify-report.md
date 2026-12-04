# Verify report: doc-drift

> **Verified:** 2026-12-03 at `5ab9d92f`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| DOCDRIFT-01 | the anchor of a doc | `scripts/report-doc-drift.test.mjs` › "the anchor of a doc reads every governed path and the verified commit" | green |
| DOCDRIFT-01 | a doc with no anchor | `scripts/report-doc-drift.test.mjs` › "a doc in scope with no anchor cannot be measured" | green |
| DOCDRIFT-01 | a doc outside the scope | `scripts/report-doc-drift.test.mjs` › "audits, decisions and the screen map template are outside the scope" | green |
| DOCDRIFT-02 | a governed file changed | `scripts/report-doc-drift.test.mjs` › "a doc with a governed file changed since its commit is behind" | green |
| DOCDRIFT-02 | nothing governed changed | `scripts/report-doc-drift.test.mjs` › "a doc whose governed files match its commit is not reported" | green |
| DOCDRIFT-02 | committed, uncommitted and untracked change | `scripts/report-doc-drift.test.mjs` › "measureDocDrift sees committed, uncommitted and untracked change through git" | green |
| DOCDRIFT-02 | the report as a process | `scripts/report-doc-drift.test.mjs` › "the report lists each doc behind and exits 1" | green |
| DOCDRIFT-03 | an unknown commit | `scripts/report-doc-drift.test.mjs` › "a doc verified at a commit the repository lacks is reported" | green |
| DOCDRIFT-03 | a governed path that is gone | `scripts/report-doc-drift.test.mjs` › "a governed path that does not exist is reported beside the drift" | green |
| DOCDRIFT-03 | a project right after init | `scripts/report-doc-drift.test.mjs` › "a project with fresh history passes right after init, and fails a real drift after its birth commit" | green |
| DOCDRIFT-04 | the diff touches a doc's governed path | `scripts/report-doc-drift.test.mjs` › "touched-by lists the docs behind that the diff reaches" | green |
| DOCDRIFT-04 | a doc behind that the diff does not touch | `scripts/report-doc-drift.test.mjs` › "touched-by leaves out a doc behind that the diff does not reach" | green |
| DOCDRIFT-05 | one generator, two documents | `scripts/docs-generate.test.mjs` › "one generator writes blocks into each of its documents" | green |
| DOCDRIFT-05 | a block no document marks | `scripts/docs-generate.test.mjs` › "a block that none of the generator's documents marks is named" | green |
| DOCDRIFT-05 | a document a prune removed | `scripts/docs-generate.test.mjs` › "a generator's document that is not in the tree is skipped" | green |
| DOCDRIFT-06 | the lists match their sources | `scripts/docs-generate.test.mjs` › "the skill, agent and gate step lists match their sources" | green |
| DOCDRIFT-06 | a skill added with no regeneration | `scripts/docs-generate.test.mjs` › "a skill missing from the generated skills list is named stale" | green |
| DOCDRIFT-06 | the renderers | `scripts/docs-generate.test.mjs` › "the tree and table renderers are deterministic" | green |
| DOCDRIFT-07 | a path that is gone | `scripts/verify-doc-paths.test.mjs` › "a cited path that does not exist is refused" | green |
| DOCDRIFT-07 | a line past the end | `scripts/verify-doc-paths.test.mjs` › "a cited line past the end of the file is refused" | green |
| DOCDRIFT-07 | a reversed range | `scripts/verify-doc-paths.test.mjs` › "a cited range whose end precedes its start is refused" | green |
| DOCDRIFT-07 | what is not a path | `scripts/verify-doc-paths.test.mjs` › "placeholders, globs, app-relative paths and fenced examples are not read" | green |
| DOCDRIFT-07 | a vendored skill | `scripts/verify-doc-paths.test.mjs` › "a vendored skill is not read" | green |
| DOCDRIFT-07 | the files outside the check | `scripts/verify-doc-paths.test.mjs` › "audits, ADRs and archived changes are not read" | green |
| DOCDRIFT-07 | a living spec's evidence | `scripts/verify-doc-paths.test.mjs` › "a living spec's evidence is read like a doc" | green |
| DOCDRIFT-07 | the repository's own docs | `scripts/verify-doc-paths.test.mjs` › "the check exits 0 over the repository and states what it read" | green |
| DOCDRIFT-08 | the registry of this repository | `scripts/validate.test.mjs` › "the registry of this repository passes its gate" | green |
| TICKET-39 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-39 | a Ready for QA step that never runs the report | `scripts/verify-skills.test.mjs` › "a dev-ticket whose Ready for QA step does not run report:doc-drift is refused" | green |
| TICKET-39 | a doc the diff reaches is behind | Not covered | not covered |
| TICKET-11 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-11 | QA's hand-off sends no message | `scripts/verify-skills.test.mjs` › "a qa-ticket whose hand-off step names no ready to merge message is refused" | green |
| TICKET-11 | QA's hand-off step is gone | `scripts/verify-skills.test.mjs` › "a qa-ticket without its hand-off step is refused" | green |
| TICKET-11 | QA moves a ticket to Done | `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket to Done is refused" | green |
| TICKET-11 | QA moves a ticket back from Ready to merge | `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket back from Ready to merge is refused" | green |
| TICKET-11 | a decide step that never runs the report | `scripts/verify-skills.test.mjs` › "a qa-ticket whose decide step does not run report:doc-drift is refused" | green |
| TICKET-11 | a green branch behind its base | Not covered | not covered |
| TICKET-11 | a green branch with a doc behind | Not covered | not covered |
| TMPL-07 | hand text around a table | `scripts/docs-generate.test.mjs` › "writes only between the markers" | green |
| TMPL-07 | a pruned table | `scripts/docs-generate.test.mjs` › "a table whose markers are gone is skipped" | green |
| TMPL-07 | a pruned document | `scripts/docs-generate.test.mjs` › "a generator's document that is not in the tree is skipped" | green |

## Gate

- `pnpm validate`: pending: main session runs pnpm validate.
- Targeted checks run on this branch, all exit 0: `node --test` of `scripts/report-doc-drift.test.mjs` (12 pass), `scripts/verify-doc-paths.test.mjs` (9), `scripts/docs-generate.test.mjs` (12), `scripts/verify-skills.test.mjs` (115), `scripts/validate.test.mjs` (42) and `scripts/report-spec-drift.test.mjs` (18, the refactored measurement); `pnpm verify:specs`, `verify:manifest:coverage`, `verify:english`, `verify:maps`, `docs:generate:check`, `verify:doc-paths` and `report:doc-drift`; `eslint` on every touched `.mjs`; `prettier --check` on `package.json`, `gates.json` and `template.manifest.json`.

## Not verified

- TICKET-39, a doc the diff reaches is behind: the rule is a procedure a dev session follows; no runner drives a
- TICKET-11, a green branch behind its base: the rule is a procedure a QA session follows; no runner drives a
- TICKET-11, a green branch with a doc behind: the rule is a procedure a QA session follows; no runner drives a
- What "synced" covered for the docs: each doc was given its anchor at the paths that decide it, and every cited path and line was made to exist; no sentence of a doc was re-read against its code, which no gate reads.
- The hand-kept listings that remain, none with a generator yet: the folder trees of `docs/architecture/web.md` and `mobile.md` (the next change, from `.agents/contracts/layers.json`); the hand rows of `docs/maps/global-map.md`, which carry what a skill or an agent is graded by, beside the generated lists; the tables of `docs/harness.md` § 3a to 3c, which say what each gate proves.
- `pnpm report:spec-drift` was not run: the specs whose code this change moved (harness/screen-templates, harness/ticket-flow) are re-verified at archive.
- A project that pruned a capability and keeps a doc that cites its paths fails `verify:doc-paths`; only the `Governs` lines sit in regions.
- The parity row for the downstream copy: the ledger is outside this repository.
