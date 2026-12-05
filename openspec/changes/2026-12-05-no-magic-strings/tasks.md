# Tasks: no-magic-strings

**Before any task.** The owner approves this proposal and answers Q1 to Q6. The apply starts only
after dantecarlo/app-monorepo-template#108 merges into `main` and this branch is brought current
with it, because #108 moves the templates, the providers and the web i18n into new folders, the
folders several of these constants land in.

The order is Certifipago's: the census first, then the constants per area, then the rule shown
failing on planted samples before it is turned on, then the docs. Each area task:

- re-runs `node openspec/changes/2026-12-05-no-magic-strings/census.mjs --kind <kind>` over its
  area until it reads 0 refused;
- runs the area's own test suite;
- commits with the census line of the area in its message.

No literal of a kind an open question decides moves before its answer.

- [ ] T1 — the census on the merged tree: re-run `census.mjs`, refresh `census.md` with the new sha and counts, and note every count #108 moved · Requirements: none · Commit: —
- [ ] T2 — `packages/core`: the five `*.type.ts` const objects and their derived aliases into sibling `*.constant.ts`, the barrel unchanged; `consentStatus.type.test.ts` and `analyticsEvent.type.test.ts` follow their units; the log and error strings into the owner's constant files · Requirements: CORE-27, CORE-29 · Commit: —
- [ ] T3 — `packages/cloudflare` and `packages/supabase`: `SignedImageUrlRejectionEnum` into `signedImageUrl.constant.ts`, the header names, SQL text and messages into their constant files · Requirements: none · Commit: —
- [ ] T4 — `packages/tooling`: the strings of its plain modules into sibling `*.constant.mjs`, the six entry points unchanged; the analytics type test cited by TOOLING-01 already moved in T2 · Requirements: TOOLING-01 · Commit: —
- [ ] T5 — `apps/web/src/components/ui`: one `as const` object per variant in each block's `*.constant.ts`, its list and union derived from it, exported from the barrel (`design.md` Decision 2); every default, JSX prop, glyph and SVG path into the block's constant or style file · Requirements: none · Commit: —
- [ ] T6 — `apps/mobile/src/components/ui`: the same as T5 · Requirements: none · Commit: —
- [ ] T7 — the templates and the other `components/` of both apps: their own values into their constant files, the `ui/` constants they pass through re-exported from the template barrel · Requirements: none · Commit: —
- [ ] T8 — `services`, `stores` and `validation` of both apps: the Items sample data from `itemsSource.helper.ts` into `itemsSource.constant.ts`, the store status unions into `*.type.ts`, comparisons onto the domain's constants · Requirements: none · Commit: —
- [ ] T9 — `lib` of both apps and the web `i18n`: storage keys, header names, event names, levels and vendor strings into each seam's constant file, typed by the vendor's type where it has one · Requirements: none · Commit: —
- [ ] T10 — `screens`, `app` and the web `middleware.ts` of both apps: route paths into `src/constants/` when two or more screens use them, else the screen's constant file; the route metadata into the route's constant file · Requirements: none · Commit: —
- [ ] T11 — the rule, test first: `eslint-local-rules/magic-string.cases.mjs` written and run red, then `eslint-local-rules/magic-string.detect.mjs` and `local/no-magic-string` until green; `aria-query` registered as a root devDependency for MAGIC-09 · Requirements: MAGIC-01, MAGIC-02, MAGIC-03, MAGIC-04, MAGIC-05, MAGIC-06, MAGIC-07, MAGIC-08, MAGIC-09, MAGIC-10, MAGIC-11, MAGIC-12 · Commit: —
- [ ] T12 — the rule shown failing before it is turned on: one planted literal per refused kind in the fixture app and the fixture package of `eslint-local-rules/__fixtures__/`, linted with the rule at `error`; the output, one report per kind, recorded in `verify-report.md` · Requirements: MAGIC-01 · Commit: —
- [ ] T13 — the rule turned on: wired by pattern over `apps/*/src/**` and `packages/*/src/**` at `error` with `linterOptions.noInlineConfig`, the fixture-app cases of `eslint-config.cases.mjs`, and `pnpm lint` exit 0 on the whole repository; `scripts/report-magic-strings.mjs` and `pnpm report:magic-strings` built on the detector, with its test, reading 0 refused · Requirements: MAGIC-12, MAGIC-13, MAGIC-15 · Commit: —
- [ ] T14 — one owner per family: check (C) of `scripts/verify-maps.mjs` removed with a test of what it leaves, and `local/no-inline-tailwind-classname` removed from the plugin and from `LOGIC_IN_HOOK_OVERRIDE` · Requirements: MAGIC-14 · Commit: —
- [ ] T15 — the docs: `docs/code-standards.md` §7 rewritten (what counts, the allowed contexts, where a constant lives, the variant constant), its §20 status, its §21 row for §7 and the row of the retired view rule; the lint table and the `verify:maps` lines of `docs/harness.md`; `docs/maps/global-map.md` for every moved file and `docs/analytics.md` for the closed list's new file; the manifest claims of the new files in `template.manifest.json`, the `openspec/README.md` § 2.1 row, and `pnpm docs:generate` · Requirements: none · Commit: —
- [ ] T16 — verify and archive: `verify-report.md` with one row per scenario and `pnpm validate`'s exit code; the deltas merged, harness/magic-strings written as a living spec, and CORE-07, CORE-14, the signed-URL requirement of packages/cloudflare and the Items requirements of apps/web and apps/mobile re-verified for their moved evidence · Requirements: none · Commit: —
- [ ] T17 — the hand-off: the Template → Certifipago row of `docs/INIT_AND_HARNESS_PLAN.md` names this change's pull request, and the Certifipago Arquitecto is told what to adopt (proposal § Adoption by Certifipago) · Requirements: none · Commit: —
