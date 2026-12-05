# Tasks: skill-completeness

Each task is built test first. Until T9 the new gate runs directly
(`node scripts/verify-skill-completeness.mjs`, `node --test scripts/verify-skill-completeness.test.mjs`)
and is no step of `pnpm validate`, so no commit leaves the gate red while skills are being
completed. A skill task sees its skills reported by the gate first, then completes them until the
gate reports none of them: a description within the bar, `evals/evals.json` of at least three
cases (two in its own work, one that hands off to the sibling its DO NOT USE names), and an Output
section where it has none. A core skill names only core siblings.

T10 and T11 ran before T8 and T9, on the orchestrator's word of 2026-12-05, since neither waits on
#108. So, until T8, the selection test of T10 reports the seven skills #108 edits, as the gate does.
After T9, the docs whose governed paths T9 changes (`scripts`, `.agents/contracts`) are verified
again, and the generated blocks and the skill registry are regenerated after `origin/main` is merged.

- [x] T1 — `scripts/verify-skill-completeness.mjs` and `scripts/verify-skill-completeness.test.mjs`, its cases exported and each seen red first; the gate reuses the frontmatter reader of `scripts/verify-skill-frontmatter.mjs` and `summaryOf` of `scripts/docs-generators/inventories.mjs`, and reads no lock · Requirements: SKILL-01, SKILL-03, SKILL-04, SKILL-05, SKILL-06, SKILL-07, SKILL-08 · Commit: b253569a
- [x] T2 — The harness skills: `new-skill` writes the bar and runs the gate, `improve-skill` audits it; `registry` and `propagate-from-template` completed · Requirements: SKILL-10 · Commit: 457e2ec2
- [x] T3 — The understand and define skills: `sdd` (an assertion names its Output section), `general-plan`, `product-discovery`, and the vendored `archify` per Q1, its description and evals recorded in `.claude/skills-lock.json` and `scripts/archify-vendor.test.mjs` green · Requirements: SKILL-08 · Commit: 37f630b1
- [x] T4 — The scaffold and build skills: `feature`, `service`, `store`, `lib`, `mock`, `product-analytics` · Requirements: none · Commit: 9ebbdd7e
- [x] T5 — The review, test and operate skills: `quality`, `perf`, `security`, `a11y`, `pre-commit`, `fix-test`, `runtime-verify` · Requirements: none · Commit: 66fe7926
- [x] T6 — The ticket-flow skills: `ticket-flow` (its DO NOT USE no longer names `sdd`), `po-ticket`, `refine-ticket`, `dev-ticket`, `qa-ticket`, `release-ticket`, `process-intake`; `node --test scripts/verify-skills.test.mjs` green · Requirements: none · Commit: 154fa742
- [x] T7 — The seven skills #108 edits, frontmatter description and `evals/` only: `arch` (its DO NOT USE no longer names `archify`), `fractal-verify`, `component`, `screen`, `modify`, `validate-all`, `test` · Requirements: none · Commit: aa54ffaa
- [ ] T8 — Once #108 has merged: `origin/main` merged into this branch, never rebased; the Output sections of the seven, each asserted by its evals, and the gate green over every skill · Requirements: SKILL-07 · Commit: —
- [ ] T9 — One owner per rule, in one commit: `verify:skill-frontmatter` narrowed to the parse and the name, its description cases moved to the completeness companion and its lock reading removed; `scripts/verify-skills.mjs` stops judging the name and the triggers; `verify:skill-completeness:test` and `verify:skill-completeness` as steps of `.agents/contracts/gates.json` and scripts of `package.json` · Requirements: SKILL-02, SKILL-11, TICKET-03 · Commit: —
- [x] T10 — `scripts/prune-boundary.skills.test.mjs`: the synthetic case of a core skill naming a pruned sibling seen red first, then every selection `/init` offers over this repository · Requirements: SKILL-09 · Commit: 58057161
- [x] T11 — The docs: the § 21 rows of `docs/code-standards.md`, `docs/harness.md`, `docs/maps/global-map.md`, the core claims of `template.manifest.json`, `docs/INIT_AND_HARNESS_PLAN.md` (the frontmatter rule, stage 4.2 and the #748 parity row), the `skill-author` agent and its projections, `pnpm docs:generate` and `.claude/skill-registry.md` from the new descriptions, the agent and the registry in 7f89a6db · Requirements: none · Commit: adabe86c
- [ ] T12 — `verify-report.md`, one row per scenario, with CI's `pnpm validate` result on the pushed branch · Requirements: none · Commit: —
- [ ] T13 — Archive: harness/skills written as a living spec and its row in `openspec/README.md`, TICKET-03 replaced, every spec `report:spec-drift` lists synced (harness/ticket-flow and harness/analytics among them), the folder moved to `openspec/changes/archive/` · Requirements: none · Commit: —

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it: "- [x] T1 — … · Requirements: CORE-04 · Commit: 1a2b3c4".
A task that touches no requirement (a migration of data, a doc) says "Requirements: none".
-->
