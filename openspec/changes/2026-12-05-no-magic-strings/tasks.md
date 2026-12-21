# Tasks: no-magic-strings, and the literal family

**Before any task.** The owner approves this proposal and answers Q1 to Q9, and `approval.json`
records that yes with the proposal's rule files. dantecarlo/app-monorepo-template#108 has merged
into this branch; the apply also waits for dantecarlo/app-monorepo-template#114, whose
`local/constant-placement` and `local/type-placement` LIT-20 leaves declarations to, and whose
type-placement ruling places the derived types of T8.

The order: the census, then the classifier and the tools that judge with it, then the values per
area, judged by that one tool, then each rule shown failing on planted samples before it is
turned on, then the agent's path, then the docs. Each area task:

- runs `pnpm report:literals` over its area until its refused strings, numbers and colours read 0;
- runs the area's own test suite;
- commits with the report line of the area in its message.

No literal of a kind an open question decides moves before its answer. Each task of the agent's
path (T21 to T40) lands with the test its requirement's scenario names.

- [x] T1 — the census on the tree the apply starts from: run `census.owner.test.mjs`, re-run `census.mjs` and `census-family.mjs`, refresh `census.md` with the sha and counts, and note every count #114 moved · Requirements: none · Commit: 433168c6
- [ ] T2 — the literals contract, test first: `.agents/contracts/literals.json` with the template's homes, token source, translator seam and hook, catalogs, shared key roots and copy layer, its one reader in `eslint-local-rules/`, failing closed on a missing field or an unknown kind · Requirements: LIT-27 · Commit: —
- [ ] T3 — the classifier and `local/no-magic-value`, test first and not yet wired: `eslint-local-rules/literal.cases.mjs` written and run red, then `eslint-local-rules/literal.detect.mjs` and the rule until green; the layout asked only through the eight questions of the layer contract's reader; the hand-over read from `settings.literals.handOver`, calling the detector each entry names; package files sent to the constant file beside them; the platform vocabularies pinned; `aria-query` registered as a root devDependency for LIT-10 · Requirements: LIT-01, LIT-02, LIT-03, LIT-04, LIT-05, LIT-06, LIT-07, LIT-08, LIT-09, LIT-10, LIT-11, LIT-12, LIT-18, LIT-28, LIT-29 · Commit: —
- [ ] T4 — `local/style-token-values` widened, test first: its raw-colour check reads every non-test source file but `packages/tokens/src`, asking the classifier whether a string is a raw colour; the config's scope widens at T19 · Requirements: LIT-13 · Commit: —
- [ ] T5 — `local/no-ui-literal`, test first and not yet wired, on the classifier, with Certifipago's semantics, the contract's `ui` layer, and no exempted value · Requirements: LIT-14 · Commit: —
- [ ] T6 — `scripts/report-literals.mjs` and `pnpm report:literals` on the classifier, with its test, printing for each kind the destination the contracts resolve and the hand-overs of each file's config; the two census scripts re-pointed at the classifier and any moved count recorded in `census.md` · Requirements: LIT-21 · Commit: —
- [ ] T7 — `scripts/verify-i18n-keys.mjs` and `pnpm verify:i18n-keys`, test first on planted catalogs and contracts, roots read from the layer contract; its run on the real catalog recorded in `census.md` and left out of `pnpm validate` until the sequel change (Q9) · Requirements: LIT-15, LIT-16, LIT-17 · Commit: —
- [ ] T8 — `packages/core`: the five `*.type.ts` const objects into sibling `*.constant.ts`, their derived types where code-standards §3.1 places them, the barrel unchanged; the value tests into `*.constant.test.ts`; the log and error strings into the owner's constant files · Requirements: CORE-27, CORE-29, LIT-01 · Commit: —
- [ ] T9 — `packages/cloudflare` and `packages/supabase`: `SignedImageUrlRejectionEnum` into `signedImageUrl.constant.ts`; the header names, SQL text, messages and the HTTP statuses of `mapSupabaseError.adapter.ts` into their constant files · Requirements: LIT-01, LIT-02, LIT-22 · Commit: —
- [ ] T10 — `packages/tooling`: the strings and numbers of its plain modules into sibling `*.constant.mjs`, the six entry points unchanged · Requirements: LIT-01, LIT-02, LIT-22 · Commit: —
- [ ] T11 — `packages/tokens`: the four Google glyph colours and the pressed opacity become named tokens, each with its test; the glyph constants of both apps read them · Requirements: LIT-13 · Commit: —
- [ ] T12 — the `ui` layer of the web app: one `as const` object per variant in each block's `*.constant.ts`, its list and union derived from it (`design.md` Decision 2); every default, JSX prop, glyph, SVG path and number into the block's constant or style file · Requirements: LIT-01, LIT-02 · Commit: —
- [ ] T13 — the `ui` layer of the mobile app: the same as T12, the pressed opacity read from its token · Requirements: LIT-01, LIT-02, LIT-13 · Commit: —
- [ ] T14 — the `templates`, `providers` and `containers` layers of both apps: their own values into their constant files, the `ui` constants a template passes through re-exported from its barrel · Requirements: LIT-01, LIT-02 · Commit: —
- [ ] T15 — the `services`, `stores` and `validation` layers of both apps: the Items sample data from `itemsSource.helper.ts` into `itemsSource.constant.ts`, the store values into the contract's layer of constants, comparisons onto the domain's constants · Requirements: LIT-01, LIT-02 · Commit: —
- [ ] T16 — the `lib` and `hooks` layers of both apps: storage keys, header names, event names, levels, the query stale time and vendor strings into each seam's constant file, typed by the vendor's type where it has one · Requirements: LIT-01, LIT-02 · Commit: —
- [ ] T17 — the `screens` and `app` layers and the root files of both apps: route paths into the home `literals.json` gives them, other values into the screen's constant file or the contract's layer of constants when two or more screens use them; the route metadata into the route's constant file or the catalog · Requirements: LIT-01, LIT-02, LIT-09 · Commit: —
- [ ] T18 — the rules shown failing before they are turned on: one planted literal per refused kind in the fixture app and the fixture package of `eslint-local-rules/__fixtures__/`, linted with the three rules at `error`; the output, one report per kind, recorded in `verify-report.md` · Requirements: LIT-01, LIT-02, LIT-13, LIT-14 · Commit: —
- [ ] T19 — the rules turned on: wired by pattern at `error`, `local/style-token-values` on its widened scope, the fixture-app cases of `eslint-config.cases.mjs`, and `pnpm lint` exit 0 on the whole repository · Requirements: LIT-08, LIT-19 · Commit: —
- [ ] T20 — one owner per kind: the hand-over entries, each naming the detector its rule exports, in the config blocks that turn `local/constant-placement` and `local/type-placement` on, and the config case that fails a block without its entry; the delta of harness/lint-rules that has LINT-06 leave a colour or copy constant to its content rule, added to this folder and built test first; the core `no-magic-numbers` and its twin removed from the source globs only, the JSX number selector and `local/no-inline-tailwind-classname` removed from the config and the plugin, checks (B) and (C) removed from `scripts/verify-maps.mjs` with a test of what it leaves, and the case that each literal or declaration has one report · Requirements: LIT-20, LIT-29 · Commit: —
- [ ] T21 — `local/no-magic-value`, its message: every report names the kind and the destination LIT-22 resolves from the contracts · Requirements: LIT-22 · Commit: —
- [ ] T22 — `local/no-magic-value`, its suggestion: the one constant of the destination that holds the value, with its import; none for zero or two · Requirements: LIT-23 · Commit: —
- [ ] T23 — `local/no-magic-value`, the scaffolds: `scripts/verify-snippets.mjs` and `pnpm verify:snippets` built test first and added to `.agents/contracts/gates.json`; the eight scaffolding skills rewritten so their snippets name constants · Requirements: LIT-24 · Commit: —
- [ ] T24 — `local/no-magic-value`, the recipes: a WRONG and a RIGHT block in §7 for every string and number kind, proven by `verify:snippets`; the `arch` skill points to §7 · Requirements: LIT-25 · Commit: —
- [ ] T25 — `local/no-magic-value`, the one-file check: the fixture case that lints a file alone and in its app, and the command in §7 · Requirements: LIT-26 · Commit: —
- [ ] T26 — `local/style-token-values`, its message: a raw colour names the token to read, or adding one · Requirements: LIT-22 · Commit: —
- [ ] T27 — `local/style-token-values`, its suggestion: the one colour token that holds the value · Requirements: LIT-23 · Commit: —
- [ ] T28 — `local/style-token-values`, the scaffolds: the skills' style snippets read tokens, and its planted line in the `verify:snippets` test · Requirements: LIT-24 · Commit: —
- [ ] T29 — `local/style-token-values`, the recipe: a WRONG and a RIGHT block for a raw colour, proven by `verify:snippets` · Requirements: LIT-25 · Commit: —
- [ ] T30 — `local/style-token-values`, the one-file check: its literal in the one-file fixture case · Requirements: LIT-26 · Commit: —
- [ ] T31 — `local/no-ui-literal`, its message: the key path under the owner and the translator hook the literals contract names · Requirements: LIT-22 · Commit: —
- [ ] T32 — `local/no-ui-literal`, no fix: the case that proves no suggestion and no fix for any copy, the product's name included (Q8) · Requirements: LIT-23 · Commit: —
- [ ] T33 — `local/no-ui-literal`, the scaffolds: the skills' view snippets read copy through `t()`, and its planted line in the `verify:snippets` test · Requirements: LIT-24 · Commit: —
- [ ] T34 — `local/no-ui-literal`, the recipe: a WRONG and a RIGHT block for each copy position, proven by `verify:snippets` · Requirements: LIT-25 · Commit: —
- [ ] T35 — `local/no-ui-literal`, the one-file check: its literal in the one-file fixture case · Requirements: LIT-26 · Commit: —
- [ ] T36 — `verify:i18n-keys`, its message: the owner path, the deletion or the recasing each finding takes · Requirements: LIT-22 · Commit: —
- [ ] T37 — `verify:i18n-keys`, its fix: `scripts/i18n-move-key.mjs` and `pnpm i18n:move-key` built test first, and the printed deletion of an unused key · Requirements: LIT-23 · Commit: —
- [ ] T38 — `verify:i18n-keys`, the scaffolds: the skills that add catalog keys write them under the block's owner path, checked by `verify:snippets` · Requirements: LIT-24 · Commit: —
- [ ] T39 — `verify:i18n-keys`, the recipe: §15.1 rewritten with the owner hierarchy read from the contract and a WRONG and a RIGHT block per catalog kind, proven by `verify:snippets`, its status "enforced by the sequel change" · Requirements: LIT-25 · Commit: —
- [ ] T40 — `verify:i18n-keys`, the one-file check: `--file`, with its test and its line in §15.1 · Requirements: LIT-26 · Commit: —
- [ ] T41 — the docs: `docs/code-standards.md` §7 rewritten (what counts, the allowed contexts, where a value lives, the variant constant), its §20 status, its §21 rows for §7, §15.1 and the retired checks; the lint table and the `verify:maps` lines of `docs/harness.md`; `docs/maps/global-map.md` for every moved file and `docs/analytics.md` for the closed list's new file; `packages/tokens/README.md` for the new tokens; the manifest claims of the new files in `template.manifest.json`, the `openspec/README.md` § 2.1 row, and `pnpm docs:generate` · Requirements: none · Commit: —
- [ ] T42 — verify and archive: `verify-report.md` with one row per scenario and `pnpm validate`'s exit code; the deltas merged, harness/literals written as a living spec, and CORE-07, CORE-14, the signed-URL requirement of packages/cloudflare and the Items requirements of apps/web and apps/mobile re-verified for their moved evidence · Requirements: none · Commit: —
- [ ] T43 — the hand-off: the Template → Certifipago row of `docs/INIT_AND_HARNESS_PLAN.md` names this change's pull request, the Certifipago Arquitecto is told what to adopt (proposal § Adoption by Certifipago), and the sequel change that moves the catalog keys is proposed (Q9) · Requirements: none · Commit: —
