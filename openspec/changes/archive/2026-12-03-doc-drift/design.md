# Design: documentation that cannot drift from the code

This is an architecture decision about the harness, not a vendor or a storage, so it stays in the
change; no ADR is written.

## Decision

A doc holds the anchor a living spec holds, and the harness measures both through one reader and
one git measurement: `scripts/report-spec-drift.mjs` keeps its behaviour, and its anchor reader
and its measurement of committed, uncommitted and untracked change move to a module
`scripts/report-doc-drift.mjs` imports as well. The documentation generator keeps its marker
grammar, `<!-- generated:<generator id>/<name> -->` to `<!-- /generated:<generator id>/<name> -->`,
and its registry changes in one way: a generator names the `documents` it writes into, and its
`generate` returns every block with no document attached, each block written where its markers are.
Shared renderers (`table`, `tree`, `frontmatter`) live in `scripts/docs-generators/` beside the
generators. The cited-path check is its own script with its own pure detector, since it reads
prose where the drift report reads git.

## Options considered

### The anchor

| Option | For | Against |
| ------ | --- | ------- |
| The spec's header lines in every doc, one reader | One format, one parser; a doc and a spec are synced the same way | A doc that governs a broad path is behind on every change to it |
| A registry file mapping each doc to its paths | Docs stay unedited | A second place to keep in step with the doc; the docs are not self-describing |
| Infer the governed paths from the doc's backticked citations | Nothing to write | Cites a path to explain it, not to govern it: a doc naming `package.json` would be behind on every dependency bump |

### The scope of the anchor (decided with evidence)

| File set | Counted by pattern | Decision |
| -------- | ------------------ | -------- |
| `docs/**` outside the three below | 22 files, about 1,850 citations in all of `docs/` | Anchor and cited paths |
| `docs/audits/**` | dated snapshots of 2026-11-04 | Neither: each is true of its date, and its paths have since moved |
| `openspec/specs/**` | 16 living specs, which keep their own anchor | Cited paths only (Q2, decided by the owner 2026-12-03): the evidence of a living spec describes the present; two stale citations were found that day (process-reaper cited `AGENTS.md:318-352`, web WEB-50 a moved line). `openspec/changes/archive/**` stays out: it is history |
| `docs/decisions/**` | 3 ADRs, 67 citations | Neither (Q1, decided by the owner 2026-12-03): an ADR records a decision at its date and is superseded by a new ADR, never edited, so checking its paths would force rewriting it when the code moves; ADR 0004 names `src/components/templates/`, which the next change moves |
| `docs/maps/screen-map.template.md` | a template a project fills | Neither: its paths are placeholders |
| `AGENTS.md`, 81 citations; `README.md`, 21 | the router and the front door | Cited paths only: what they describe is the whole repository, so an anchor would list them behind on every change; the write guard and `verify:agent-context` already hold `AGENTS.md` |
| every `SKILL.md`, 34 skills, 429 citations | procedures, graded by `verify:skills` | Cited paths only: the ticket skills are governed by the ticket-flow spec, and the rest by their own structural checks |

### The generator registry

| Option | For | Against |
| ------ | --- | ------- |
| `documents` on a generator, blocks matched to markers by id | One source fills blocks in several documents (the `src/` trees of the web and mobile docs from one contract); the screen-templates generator changes by one field | A generator that returns a block for a document it did not name is caught only by the markers check |
| One generator per document, shared helpers | The registry contract is unchanged | The same contract read twice, once per app, and two generators to keep in step |
| Blocks keyed by document path | Explicit | A new key shape in every marker and every test; ids are already `<generator>/<name>` |

### The ticket rule

| Option | For | Against |
| ------ | --- | ------- |
| `--touched-by <ref>` on the report, run by `dev-ticket` and `qa-ticket` | A ticket is blocked only by docs its own diff reaches; the report is the one measurement | A doc behind through an earlier change is not the ticket's, and is left to the gate |
| `pnpm validate` alone | Nothing new in the skills | The gate lists every doc behind, so an unrelated ticket fails on a doc it never touched, and the dev session learns of its own docs only at the end |

## Why this one

The living specs already prove the model: `report:spec-drift` runs in every `pnpm validate`, and
its `Governs` lines are read by one parser. A doc is a spec without requirements, so the same
lines cost no new concept, and the sync is the one the `sdd` skill already performs. The
registry change is the smallest that lets the next change generate two documents from one
contract. The ticket rule uses the report's own measurement, so the flow and the gate cannot
disagree about what is behind.

A consequence for the sync tasks: a `Governs` line names the narrowest paths that decide whether
the doc is still true, never a whole tree such as `scripts/`; a doc with no narrow set is a
sign it should be split or left to a generated block. A doc that governs paths of an optional
capability keeps that `Governs` line in a region of the capability (`docs/manifest.md` § Regions)
so a prune does not leave a missing path behind.

## Decided by the owner

- **Q1** — decided: ADRs and audits are outside the anchor and the cited-path check.
- **Q2** — decided: the living specs join the cited-path check, the archived changes stay out;
  `openspec/README.md` § 5 changes with it (T8).
