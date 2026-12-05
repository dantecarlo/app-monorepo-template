# Tasks: src-structure-and-layer-contract

- [ ] T1 — Merge `origin/main` (with #106) into the branch, never rebase; re-measure the `@/` import edges of both apps against the matrix and record any break beyond the five of D7 here before building · Requirements: none · Commit: —
- [ ] T2 — The contract `.agents/contracts/layers.json` and its one reader, which refuses a duplicate layer, an unknown import target and a cycle; the cases of `scripts/verify-structure.test.mjs` first, seen red · Requirements: ARCH-01 · Commit: —
- [ ] T3 — `verify:structure` reads the contract: folders, block entries and barrels, casing, child folders and the suffixes per layer, on fixture trees first; `verify:structure:test` and its step in `.agents/contracts/gates.json` and `package.json` · Requirements: ARCH-02, ARCH-03, ARCH-10 · Commit: —
- [ ] T4 — `local/layer-imports` at `error` on `apps/*/src/**`, every app by pattern: the cases of `eslint-local-rules/layer-imports.cases.mjs` first, seen red, then the detector and the rule; the fixture app of `eslint-local-rules/__fixtures__/apps/` judged too · Requirements: ARCH-04, ARCH-05, SEAM-09 · Commit: —
- [ ] T5 — The suffix `.provider.tsx`: the filename rule, the view overrides of `eslint.rules.mjs`, `local/suffix-contract` and `verify:tests`, each case first · Requirements: ARCH-06, SEAM-09 · Commit: —
- [ ] T6 — Templates to `src/templates/` in both apps, with their tests; `local/screen-imports-templates` and `local/template-imports-ui` read the folder from the contract, `local/data-state-contract` judges `src/templates/` and `src/providers/`, the casing globs, the `@app/ui-contracts` seam and the `screen-templates` prune paths follow; the rules' cases updated first · Requirements: TMPL-02, TMPL-03, UIC-02, WEB-91, WEB-92, WEB-93, MOBILE-86, MOBILE-87, MOBILE-88 · Commit: —
- [ ] T7 — Providers to `src/providers/<Name>/<Name>.provider.tsx`: web `AuthProvider` and `ThemeProvider`, mobile `AuthProvider` and `RootErrorBoundary`, with their tests and every importer; the lib vendor providers per the owner's answer to Q1 · Requirements: ARCH-03, ARCH-06 · Commit: —
- [ ] T8 — Web `src/i18n/` folded into `src/lib/i18n/`, its tests with it; `apps/web/next.config.ts` loads the request config by its new path; the `next-intl` seam and the `i18n` prune paths follow · Requirements: WEB-60 · Commit: —
- [ ] T9 — `ui/Toast` renders the toasts it is given and a container `components/Toast/` reads the toast store, in both apps; the roots render the container · Requirements: ARCH-04 · Commit: —
- [ ] T10 — `useAppMutation` hands its toasts to the notifier the root gives `AppQueryProvider`, bound there to the toast store, in both apps · Requirements: WEB-100, MOBILE-94 · Commit: —
- [ ] T11 — Mobile `StatusBarStyleType` declared by `src/lib/theme/`, taken from there by `ui/StatusBar` · Requirements: MOBILE-72 · Commit: —
- [ ] T12 — Web theme controller: `lib/theme/` declares its context and `useTheme`, `providers/ThemeProvider` fills it from the theme store, `ui/ThemeToggle` reads only `lib/theme`; WEB-18's tests stay green · Requirements: ARCH-04 · Commit: —
- [ ] T13 — Web `loadItemsSummary.service.ts` removed; the home route calls the Items domain's summary service; WEB-01 and WEB-93's tests stay green · Requirements: ARCH-03 · Commit: —
- [ ] T14 — The `layers` generator: the tree into `docs/architecture/web.md`, `docs/architecture/mobile.md` and the `arch` skill, the matrix into `docs/architecture/shared.md` and the `arch` skill, the cases of `scripts/docs-generate.test.mjs` first; the hand trees replaced by its markers · Requirements: ARCH-07, DOCDRIFT-06 · Commit: —
- [ ] T15 — The skills: `arch`, `fractal-verify`, `component`, `screen` and `modify` cite the contract and the new folders; `validate-all` and the `validator` agent gain G-architecture, projected; the `test` skill names the provider test · Requirements: ARCH-08, ARCH-09 · Commit: —
- [ ] T16 — The docs: ADR 0007; the LAW's path and one Conventions line in `AGENTS.md`; `docs/code-standards.md` § 0, § 3, § 12 and § 21; `docs/architecture/*.md`; `docs/harness.md`; the maps; `README.md`; stage 4.2 and decision 32 of `docs/INIT_AND_HARNESS_PLAN.md`; the new row of `openspec/README.md`; ownership in `template.manifest.json` · Requirements: none · Commit: —
- [ ] T17 — `verify-report.md`, one row per scenario; `ATL_TEMPLATE_SELF=1 pnpm validate`, its exit code recorded · Requirements: none · Commit: —
- [ ] T18 — Archive: the deltas merged, harness/architecture written as a living spec, every spec `report:spec-drift` lists synced, the folder moved to `openspec/changes/archive/` · Requirements: none · Commit: —

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it: "- [x] T1 — … · Requirements: CORE-04 · Commit: 1a2b3c4".
A task that touches no requirement (a migration of data, a doc) says "Requirements: none".
-->
