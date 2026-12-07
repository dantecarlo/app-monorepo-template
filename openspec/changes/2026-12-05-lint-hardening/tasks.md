# Tasks: lint-hardening

Apply starts after #108 merges. Every rule follows the same four steps, in order, each a commit
of its own:
- **planted:** its cases go in red against samples that break it;
- **built:** the rule makes them green;
- **purged:** the census sites of each area are fixed, one area per commit — `apps/web`,
  `apps/mobile`, `packages/*`, `scripts/`, `eslint-local-rules/`, `.claude/`;
- **on:** the rule is turned on at `error` by pattern, over a tree that already passes.

No rule is turned on over code that still breaks it, and no allowlist is written.

- [ ] T1 — `pnpm lint:tooling` and its gate step; the root tooling block of `eslint.config.mjs` ready to take this unit's rules, with none on yet; the fixture case for a new app and the tooling case planted red · Requirements: LINT-01 · Commit: —
- [ ] T2 — `local/no-inline-directive` and its detector, planted red; `noInlineConfig` and `ban-ts-comment` off; the census finds no site, so it goes straight on · Requirements: LINT-02 · Commit: —
- [ ] T3 — `react/jsx-props-no-spreading` case for a `ui/` block, planted red; the 9 `ui/` blocks and the 4 web tests name the props they hand on; `UI_COMPONENT_OVERRIDE` removed · Requirements: LINT-03 · Commit: —
- [ ] T4 — `local/no-let` and `no-var` in the base rules, planted red; purge of the 187 production and 44 test `let`s by area; on · Requirements: LINT-04 · Commit: —
- [ ] T5 — `runSequentially` in the tooling package, test first · Requirements: TOOLING-23 · Commit: —
- [ ] T6 — `local/no-loop`, planted red; purge of every loop by area, sequential awaits through `runSequentially`; on · Requirements: LINT-05 · Commit: —
- [ ] T7 — the constant classifier and `local/constant-placement`, planted red with every row of the design's table; purge by area, scripts into `<name>.constant.mjs` beside their owner; on · Requirements: LINT-06 · Commit: —
- [ ] T8 — `local/constant-case` on the same classifier, planted red; purge by area, fixed where no importer exists; on · Requirements: LINT-07 · Commit: —
- [ ] T9 — `local/type-placement`, planted red; purge of the 113 production and 41 test declarations, derived and schema types into type files with `import type`; `local/suffix-contract` removed; the SEAM-09 fixture cases updated · Requirements: LINT-08, SEAM-09 · Commit: —
- [ ] T10 — `local/single-object-params`: the one-parameter, callee, JSX and place-and-type cases planted red; the name lists removed; purge by area; flipped to `error` with tests and `.mjs` in scope · Requirements: LINT-09 · Commit: —
- [ ] T11 — `local/test-each-title`, planted red; the census finds no site, so it goes straight on · Requirements: LINT-10 · Commit: —
- [ ] T12 — the sweep on the no-force hook's readers, planted red with every source of the design's table; the verdict key of `forms.mjs` renamed and the seven unreadable fences rewritten; `verify:no-force` as a gate step · Requirements: LINT-11 · Commit: —
- [ ] T13 — every rule's `meta.docs.url`, message and recipe: the wrong and right fences and the one-file check in `docs/code-standards.md` §1.1, §3.1, §4, §5, §9, §11 and §20, and the §21 rows of the proposal · Requirements: LINT-12 · Commit: —
- [ ] T14 — the helper key of the layer contract, `verify:structure` reading it, the `layers` generator, and `docs/architecture/shared.md` regenerated · Requirements: ARCH-11 · Commit: —
- [ ] T15 — the LAW "Check the present before acting on a note" in `AGENTS.md`, with its paragraph under § What backs each LAW of `docs/code-standards.md`; `codex-budget:test` green · Requirements: none · Commit: —
- [ ] T16 — the Template → Certifipago ledger row brought to what landed, and the adoption notes of `docs/propagation.md` (the rule renames, the `STRICT_ES_AREAS` that go, #1026's scripts replaced by the sweep) · Requirements: none · Commit: —
- [ ] T17 — `sync` of every living spec whose evidence lines the purge moved, listed by `pnpm report:spec-drift` · Requirements: none · Commit: —
- [ ] T18 — the verify report, `pnpm validate`, and the archive · Requirements: none · Commit: —
