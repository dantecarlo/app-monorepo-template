# Tasks: lint-hardening

Apply starts after #108 merges. Every rule follows the same four steps, in order, each a commit
of its own:
- **planted:** its cases go in red against samples that break it;
- **built:** the rule makes them green;
- **purged:** the census sites of each area are fixed, one area per commit — `apps/web`,
  `apps/mobile`, `packages/*`, `scripts/`, `eslint-local-rules/`, `.claude/`;
- **on:** the rule is turned on at `error` by pattern, over a tree that already passes.

No rule is turned on over code that still breaks it, and no allowlist is written. The five
deliverables of the owner's rule of 2026-12-05 07:57 are T13 to T17, each with its own test.

- [x] T1 — `pnpm lint:tooling` and its gate step; the root tooling block of `eslint.config.mjs` ready to take this unit's rules, with none on yet; the fixture case for a new app and the tooling case planted red · Requirements: LINT-01 · Commit: 1e199755
- [x] T2 — `local/no-inline-directive` and its detector, planted red; `noInlineConfig` and `ban-ts-comment` off; the census finds no site, so it goes straight on · Requirements: LINT-02 · Commit: aa994409
- [x] T3 — `react/jsx-props-no-spreading` case for a `ui/` block, planted red; the 9 `ui/` blocks and the 4 web tests name the props they hand on; `UI_COMPONENT_OVERRIDE` removed · Requirements: LINT-03 · Commit: c0f4dc0a
- [x] T4 — `local/no-let` and `no-var` in the base rules, planted red; purge of the 187 production and 44 test `let`s by area; on · Requirements: LINT-04 · Commit: cdae37dd
- [x] T5 — `runSequentially` in the tooling package, test first · Requirements: TOOLING-23 · Commit: 10a35671
- [x] T6 — `local/no-loop`, planted red; purge of every loop by area, sequential awaits through `runSequentially`; on · Requirements: LINT-05 · Commit: cdae37dd
- [x] T7 — the constant classifier and `local/constant-placement`, planted red with every row of the design's table; purge by area, scripts into `<name>.constant.mjs` beside their owner; on · Requirements: LINT-06 · Commit: cdae37dd
- [x] T8 — `local/constant-case` on the same classifier, planted red; purge by area, fixed where no importer exists; on · Requirements: LINT-07 · Commit: cdae37dd
- [x] T9 — `local/type-placement`, planted red; purge of the 113 production and 41 test declarations, derived and schema types into type files with `import type`; `local/suffix-contract` removed; the SEAM-09 fixture cases updated · Requirements: LINT-08, SEAM-09 · Commit: cdae37dd
- [x] T10 — `local/single-object-params`: the one-parameter, callee, JSX and place-and-type cases planted red; the name lists removed; purge by area; flipped to `error` with tests and `.mjs` in scope · Requirements: LINT-09 · Commit: cdae37dd
- [x] T11 — `local/test-each-title`, planted red; the census finds no site, so it goes straight on · Requirements: LINT-10 · Commit: cdae37dd
- [x] T12 — the sweep, scripts/verify-no-force.mjs on the no-force hook's readers, planted red with every source of the design's table; the seven unreadable fences rewritten; `verify:no-force` and its test as gate steps · Requirements: LINT-11 · Commit: 1be2b2cd
- [x] T13 — deliverable 1: every message of every rule names the fix, and the placement messages the path pattern of the file it goes to; its test reads every message · Requirements: LINT-12 · Commit: 10e9f45d
- [x] T14 — deliverable 2: the autofixes and suggestions of LINT-04 and LINT-07, and the test that every fix leaves code its rule no longer reports · Requirements: LINT-12 · Commit: 10e9f45d
- [x] T15 — deliverable 3: the TypeScript fences of the `component`, `screen`, `service`, `feature`, `store`, `lib`, `modify` and `test` skills made whole files that pass every rule, and the golden scaffold test that fills and lints them · Requirements: LINT-13 · Commit: 49b55bd9
- [x] T16 — deliverable 4: each rule's `meta.docs.url` and its wrong and right recipe per kind in `docs/code-standards.md` §1.1, §3.1, §4, §5, §9, §11 and §20, the §21 rows of the proposal, and the `arch` skill pointing to every recipe; its test reads them · Requirements: LINT-12 · Commit: cdae37dd
- [x] T17 — deliverable 5: the one-file checks documented in `docs/code-standards.md`, and `--path` on the sweep; its test runs the sweep on one file · Requirements: LINT-12 · Commit: e63b2194
- [x] T18 — the helper key of the layer contract, `verify:structure` reading it, the `layers` generator, and `docs/architecture/shared.md` regenerated · Requirements: ARCH-11 · Commit: fd279b08
- [x] T19 — the LAW "Check the present before acting on a note" in `AGENTS.md`, with its paragraph under § What backs each LAW of `docs/code-standards.md`; `codex-budget:test` green · Requirements: none · Commit: 05a9182b
- [x] T20 — the Template → Certifipago ledger row brought to what landed, and the adoption notes of `docs/propagation.md` (the rule renames, the `STRICT_ES_AREAS` that go, #1026's scripts replaced by the sweep) · Requirements: none · Commit: 438555e7
- [x] T21 — `sync` of every living spec whose evidence lines the purge moved, listed by `pnpm report:spec-drift`, and the names the purge renamed (the enum-like constants of packages/core, packages/cloudflare, packages/i18n and apps/web lose their `Enum` spelling, `PII_KEYS` moves to `scrubPII.constant.ts`, `scrubPII` takes `{ input }`) · Requirements: none · Commit: f6b4a9aa
- [x] T23 — Q6: the classifier reads a JSON import's value as fixed and skips a `declare const`, and a call on a binding typed by a package dictates its callback's signature; one case each, planted red · Requirements: LINT-06, LINT-07, LINT-09 · Commit: 05b8ecba
- [x] T24 — Q7: `IAppTranslator.t` takes `{ key, params }`; the port, both apps' adapters, every call site and mock, the skills and the recipe that show it · Requirements: I18N-12 · Commit: 7cdd631a
- [x] T25 — Q8 and Q9: the write guard's and the no-force hook's scanners rewritten to the rules, each module loading on its own; each hook's `claude-hook.mjs` a starter that loads its body, `hook.mjs`, inside one `try`, the payload and the verdict read and printed by `write-guard/hook-io.mjs`; a body that cannot load refused, planted red · Requirements: GUARD-03, LINT-04, LINT-05, LINT-06, LINT-09 · Commit: 39d37abb
- [x] T26 — `local/no-jsx-spread`: the detection of `react/jsx-props-no-spreading` under a message that names the fix, held to the plugin's rule finding by finding · Requirements: LINT-03, LINT-12 · Commit: e36fc762
- [x] T27 — the review of the harness half: every reader of both agent hooks costs in proportion to the command, counted by `cost.test.mjs` over 53 shapes and red before the fix; the PowerShell reader refuses past a budget; the sweep fails when it has nothing to read, and its files take the gate's name · Requirements: LINT-11 · Commit: b37af29e
- [x] T28 — the review of the runtime half: the pgTAP reader and four script readers take a list of any length with no stack frame per item, four more copy no result at each item, and `docs/propagation.md` names every exported signature the change altered · Requirements: none · Commit: f989a701
- [x] T29 — the review of the tests and of the UI: the cost count sees every kind of work and fails fifteen planted readers; a case per reader, spelling and line of the force sweep; both PostHog scrubs in every consent mode; state changes that start from the latest state; the accessibility props the blocks lost with the spread · Requirements: LINT-03, LINT-06, LINT-09, LINT-11 · Commit: 94e9beea
- [x] T30 — the review of the architecture: a directive on the last line of a block comment; the force sweep read in every spelling, over a JSON file that does not parse, and free of the GIT_DIR a hook hands it; every shape of a test table and of its title; a framework name only where its route file exports it; an object of imported functions is behaviour, and each registry back beside its code; e2e/ held to the rules; a setter · Requirements: LINT-01, LINT-02, LINT-06, LINT-07, LINT-09, LINT-10, LINT-11 · Commit: 1a4b5ad1
- [x] T31 — the review of the documents: the deltas of SUPABASE-02 and I18N-10; a fix for awaits in order that an app can write; the mock skill as the ninth scaffold; the standards say every place a positional parameter stays and what the classifier decides; the adoption notes name every file and surprise; the guard holds the constants of the identity reader · Requirements: LINT-05, LINT-12, LINT-13, TOOLING-23 · Commit: 74b6cec3
- [x] T32 — the record of the sampled mobile screens holds the text fields, which the stand-in of `TextInput` rendered as nothing before · Requirements: MOBILE-59 · Commit: f62560cb
- [x] T33 — every tracked file is read or listed as not read with its reason, and a file of neither fails the sweep; the SDD config's commands are read; Python leaves LINT-11 (Q10) · Requirements: LINT-11 · Commit: 73a41423
- [x] T22 — the verify report, the gate left to CI, and the archive · Requirements: none · Commit: d9dca861
