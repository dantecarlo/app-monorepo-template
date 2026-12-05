# Proposal: lint hardening, every member a rule at error by pattern

> **Status:** open

## Why

Several conventions of `docs/code-standards.md` and two LAWs of `AGENTS.md` hold today by review
alone, or by a rule at `warn` that no gate fails on. §21 names the gaps:
- §1.1 ES6+ is "**none yet**".
- §5 single-object parameters is "**warn only**".
- §20's ratchet is "**none yet**".
- No gate reads a force or skip outside an agent's own commands.

A census of this tree (2026-12-05, `HEAD` `8a40a88b`, production / test counts) measures what each
member would flag:

| Member | What it would flag today |
| ------ | ------------------------ |
| 1. Inline lint, TypeScript or config directives | 0 in code; the 10 hits of the spellings are prose in the docs |
| 2. JSX spread | 13: 9 `ui/` blocks (mobile `AuthField`, `GlassCard`, `Icon`; web `AuthField`, `Button`, `Chip`, `GlassCard`, `Icon`, `IconButton`), 4 web tests; all under the override that switches the rule off in `ui/` |
| 3. Strict ES | `let` 187 / 44 (165 / 23 in `scripts/`); loops: `for` 21 / 4, `for...of` 135 / 273, `for await` 2 / 0, `while` 27 / 1, none in app production code; module constants outside a constant file about 1,670 in production, about 1,520 of them in `scripts/` and `eslint-local-rules/` |
| 4. Single-object params | ≥ 2 positional 25 / 28 (the `warn` today); one positional 306 / 161 declared, 166 / 89 members, 48 / 64 handed to a call of ours, 5 / 10 JSX handlers |
| 5. Force sweep | `force: true` once (`scripts/agent-harness/no-force/forms.mjs:296`, the detector's own verdict object); the three registered `taskkill /F`; 7 doc fences the hook's reader cannot read; 0 in CI, husky and `package.json` scripts |
| 7. Constant case | fixed values not ALL_CAPS: object 63 / 31, array 17 / 29, primitive 9, expression 17 / 1, alias 9 / 33, data call 5 / 4 |
| 8. Type placement | 113 production declarations outside a `.type.ts`: 50 in constant files (12 enums), 21 helpers, 14 stores, 9 adapters, 6 schemas, 3 styles, 2 configs, 8 with no suffix; 41 in tests; 10 `.d.ts` files |
| 9. Helper menu | no block of a judged layer holds two helpers; the only folders with several are `lib/query` (4, a library seam) and web `src/i18n` (2, which #108 moves into `lib/i18n`) |
| `test.each` titles | 18 tables, every literal title with a placeholder: 0 |

The census script and its output are measurement only and are not committed.

The owner's words:

- 2026-12-05 07:53 (translated from Spanish): "better you go ahead with it and declare all the
  specs to do it; let the Certifipago project adopt it"
- 2026-12-05 07:55 (translated from Spanish): "Yes, all of it; you create everything needed so
  the rule comes out solid"
- 2026-12-05 07:57 (translated from Spanish, as the Arquitecto relayed it): every rule ships with a
  lint message that names the fix, an autofix or suggestion where safe, scaffolds proven by a
  golden test, a wrong and right recipe in code-standards, and a documented one-file check.

The members' definitions come from decisions the owner already took for Certifipago, adopted here
word for word where they apply. Each of these was translated from Spanish:

- 2026-12-03, on the strict ES rule set (#1025, "I approve the new rules"):
  - A constant is a data literal or an alias, never a call result.
  - `*.style.ts` counts as a constant file.
  - A test keeps its fixtures, so placement is production only; `let` and loops apply to tests
    too.
  - A sequential `await` goes through one shared helper.
  - An early exit uses `find`, `some` or `every`.
  - Mutable state becomes a const holder or a closure.
  - In `.mjs` scripts, constants go in a `<name>.constant.mjs` beside their owner, path
    constants included.
  - Ignored config files are out of scope.
  - Framework constants are exempt by name.
  - Each rule is turned on at zero, with no allowlist.
- 2026-12-04, option C: a literal that holds a call is a constant; a property of a call result
  is not; an object made only of functions is a service, not a constant.
- 2026-12-03 12:21: "every type lives in its block's `.type.ts`", derived types included (a type
  derived from a constant reaches it with `import type`), and the check reads the whole
  repository.
- 2026-12-03 12:28: every fixed value is ALL_CAPS; only a value created at run time stays
  camelCase.
- 2026-12-03 12:33: every function of ours takes one named object, even with one parameter; only
  a callback whose signature its caller dictates stays positional. Option B, the same day: no
  zone switched off and no exception list; the rule learns the dictated shapes by callee or type.
  #960: a vendor-dictated signature is decided by place and type, not by a name list.
- 2026-12-03: "never `...props`… if something is needed it is connected and that's it".
- 2026-12-03 22:57: a `test.each` title is `'%s'` with the name as the row's first element, or a
  descriptive title with a printf placeholder or a `$name`.
- #1003, the LAW "Check the present before acting on a note", backed by review only.

## What changes

One owner per rule. The table says which rule each member is and what it replaces or extends;
no member adds an allowlist.

| Member | Rule or gate | Replaces or extends |
| ------ | ------------ | ------------------- |
| 1. No inline directive (LINT-02) | `linterOptions.noInlineConfig` and `local/no-inline-directive` at `error`; the same detector inside `verify:no-force` for the files ESLint does not lint | replaces `@typescript-eslint/ban-ts-comment`, switched off so one rule owns TypeScript directives; settles §20's `reportUnusedDisableDirectives`, since no directive can exist |
| 2. No JSX spread (LINT-03) | `react/jsx-props-no-spreading` at `error` in every file | extends it to `ui/`: the `UI_COMPONENT_OVERRIDE` of `eslint.rules.mjs` goes |
| 3. Strict ES (LINT-04, LINT-05, LINT-06) | `local/no-let` with `no-var`; `local/no-loop`, which owns every loop shape; `local/constant-placement` | new; `no-var` moves into the base rules for every file, where tseslint set it for TypeScript only; `prefer-const` is not added, as `local/no-let` leaves it nothing |
| 4. Single-object params (LINT-09) | `local/single-object-params` at `error`, one positional parameter included, tests and `.mjs` included, dictated shapes by callee, by JSX attribute, or by a package's type inside the package's seam | extends the rule; its name lists (`THIRD_PARTY_CALLBACK_NAMES`, `EVENT_PARAM_RE`) go |
| 5. Force sweep (LINT-11) | `verify:no-force`, a gate step that reads every tracked script, config, workflow, hook, `package.json` script and doc fence with the no-force hook's own readers | extends the hook of `scripts/agent-harness/no-force/` from an agent's commands to files |
| 6. Check the present | a LAW of `AGENTS.md` and its paragraph in §21 | review only, as in Certifipago #1003; no requirement |
| 7. Object constant case (LINT-07) | `local/constant-case`, sharing the constant classifier of LINT-06 | extends §4: `@typescript-eslint/naming-convention` keeps interfaces, types and enums, and has no variable selector |
| 8. Type placement (LINT-08) | `local/type-placement` over every TypeScript file | replaces `local/suffix-contract`, which judged views and hooks only; its constant half moves to `local/constant-placement` |
| 9. Helper menu (ARCH-11) | one helper per block, named after it, a hook block included, read from the layer contract by `verify:structure` | extends #108's contract and gate |
| `test.each` titles (LINT-10) | `local/test-each-title` | new |

The shared parts:

- **Scope by pattern (LINT-01).** Every rule of this unit applies to every JavaScript and
  TypeScript file of `apps/*/**`, `packages/*/**` and the root tooling: `scripts/**`,
  `eslint-local-rules/**`, the `.mjs` files under `.claude/`, and the root `.mjs` files. An app or
  package added later is judged with no config change. Today no gate lints the root tooling, so
  this adds `pnpm lint:tooling` as a gate step; it applies this unit's rules, not the whole base
  set.
- **One sequential runner (TOOLING-23).** The tooling package gains one helper for a sequential
  `await`, the only way a loop of awaits survives `local/no-loop`.
- **Messages and recipes (LINT-12).** Every rule's message names its fix. An autofix exists only
  where the rewrite keeps behaviour:
  - a `let` never reassigned becomes a `const`;
  - a binding with no importer is renamed to its case.

  Each rule's section of `docs/code-standards.md` gains a wrong and right recipe and the one-file
  check, `pnpm exec eslint <path>`.
- **Seam-09 follows (SEAM-09).** The fixture of "the base rules" moves its interface into a type
  file, since `local/type-placement` now reports it. "The suffix contract" scenario becomes "the
  placement rules".
- **The purge, in this change.** Every site the census lists is fixed area by area before its
  rule is turned on. Each rule is first shown failing on planted samples (`tasks.md`). The living
  specs whose evidence lines the purge moves are synced in this change.

What §21 of `docs/code-standards.md` reads after the change:

| Rule | Method | Mechanism |
| ---- | ------ | --------- |
| §1.1 ES6+ over ES5 | lint | `local/no-let` + `no-var` + `local/no-loop` + `local/constant-placement`, by pattern, root tooling included |
| §3.1 Type placement | lint | `local/type-placement` on every TypeScript file; a `.d.ts` is a type file |
| §4 Naming conventions | lint | `@typescript-eslint/naming-convention` + `local/constant-case` |
| §5 Single-object params | lint | `local/single-object-params` at `error`, dictated shapes by callee, JSX attribute, or a package's type inside its seam |
| §9 `test.each` titles | lint | `local/test-each-title` |
| §11 No JSX prop spreading | lint | `react/jsx-props-no-spreading`, `ui/` included |
| §20 No inline disable | lint + script | `noInlineConfig` + `local/no-inline-directive`; `verify:no-force` for files ESLint ignores |
| §20 Severity ratchet | **partial** | no inline directive is possible; `--max-warnings 0` is still missing (out of scope) |
| §12 One helper per block | script | `verify:structure` reading the contract's `helper` key |
| LAW: a check is never forced or skipped | agent hook + script + test + review | the hook, and `verify:no-force` over every tracked script, config, workflow, hook, `package.json` script, doc fence and test file |
| LAW: check the present | review | — |

**Certifipago adopts it** through `docs/propagation.md`. ESLint rules and gates go eagerly, step 3
first. At adoption:
- The template's rules replace Certifipago's own implementations: #1025's `local/no-let`,
  `local/no-loop` and `local/module-constant-placement` with its `STRICT_ES_AREAS`; #1026's
  `force-option` scripts and `removeIfPresent`; #960's boundary in `local/single-object-params`.
- Its open tickets for no-inline-eslint-disable, no-jsx-spread, the block helper menu, object
  constant case, type placement and the single-object scope close in favour of the template's
  rules.
- The ledger row in `docs/INIT_AND_HARNESS_PLAN.md` § Template → Certifipago records it.

**Sequencing.** Apply starts after #108 merges: ARCH-11 extends #108's contract, and SEAM-09 is
written over #108's version of it.

## Out of scope

- The literal family: no magic strings or values, no literal UI strings, and i18n keys mirroring
  their owner. Another session owns it. `local/constant-placement` moves the module constants
  that exist; it judges no inline literal.
- `--max-warnings 0`. `local/no-non-ascii-identifier` (§15) stays at `warn` under its own owner,
  so a zero-warning gate is its change, not this one.
- Scoped `off` overrides in `eslint.config.mjs`. They are §20's tier 2, a config decision the
  owner reviews; this change judges inline directives only.
- What #108 builds: the layer contract, `local/layer-imports`, `verify:architecture` and the
  `layers` generator.

## Open questions

- **Q1.** A module `new Set([...])` or `new Map([...])` of literals: is it a constant (ALL_CAPS,
  in a constant file) or a value built at load (camelCase, where it is)? The two Certifipago
  decisions disagree: "never a call result" against "a Set or Map built at load stays camelCase".
  Recommended: a constant when every argument is a constant, because the value is fixed data.
- **Q2.** Does a service domain follow the one-helper block rule? Recommended: yes, one helper
  under the name the `service` skill emits (`<domain>Source.helper.ts`). Every domain holds one
  today, so nothing moves.
- **Q3.** "Scaffolds proven by a golden test": the template has no generator, only the TypeScript
  fences of the scaffolding skills with `{Name}` placeholders. Recommended: one test that fills
  each fence of the `component`, `screen`, `service`, `store`, `lib`, `feature`, `mock` and `test`
  skills with a sample name and lints it against this unit's rules, failing on any finding.

## Affected specs

- harness/lint-rules (new, prefix `LINT`): added LINT-01 to LINT-12
- harness/architecture (created by #108): added ARCH-11
- `openspec/specs/harness/dependency-seams/spec.md`: modified SEAM-09
- `openspec/specs/packages/tooling/spec.md`: added TOOLING-23
