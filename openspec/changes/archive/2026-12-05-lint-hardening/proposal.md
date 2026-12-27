# Proposal: lint hardening, every member a rule at error by pattern

> **Status:** archived — 2026-12-21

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
- 2026-12-05 07:57 (translated from Spanish): "everything we do should not stay only as rules,
  but also how the agents can apply it, and not keep bouncing off the linter". The main session
  relayed what it asks of every rule: a lint message that names the fix and where it goes, an
  autofix or suggestion where the fix is mechanical and safe, scaffolding skills that emit
  compliant code proven by a golden test, a wrong and right recipe in code-standards, and a
  documented one-file check.
- 2026-12-05 09:01 (translated from Spanish), on the three open questions of this proposal: "Yes,
  I approve the recommendations".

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
| 2. No JSX spread (LINT-03) | `local/no-jsx-spread` at `error` in every file: the detection of `react/jsx-props-no-spreading`, under a message that names the fix (LINT-12) | extends it to `ui/`: the `UI_COMPONENT_OVERRIDE` of `eslint.rules.mjs` goes |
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
- **The agent's path for every rule (LINT-12, LINT-13).** The owner's rule of 07:57 is met by
  five deliverables, each a task with its own test:
  1. **A message that names the fix and where it goes**: what to write instead, and the path
     pattern of the file that owns it (`<name>.constant.ts` beside the file, the block's
     `<Name>.type.ts`), so an agent fixes it in one read.
  2. **An autofix or a suggestion** wherever the rewrite is mechanical and keeps behaviour: a
     `let` never reassigned becomes a `const`; a binding no other module imports is renamed to
     its case; an exported one gets a suggestion. A move to another file, a rewrite of a loop
     and a change of a signature with its callers are not mechanical, so their messages carry
     the whole fix instead.
  3. **Compliant scaffolds (LINT-13)**: the `component`, `screen`, `service`, `feature`, `store`,
     `lib`, `modify` and `test` skills emit code that passes every rule of this unit from the
     first write. Their TypeScript fences are updated in this change, and a golden test fills
     each fence with a sample name and lints it, failing on any finding.
  4. **A recipe**: each rule's section of `docs/code-standards.md` holds a wrong and right
     example per kind of finding, and the `arch` skill points to those sections.
  5. **A one-file check**: `docs/code-standards.md` documents how an agent checks one touched
     file before the full gate, `pnpm exec eslint <path>` from the root, and
     `pnpm verify:no-force --path <path>` for the sweep.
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
| §11 No JSX prop spreading | lint | `local/no-jsx-spread`, `ui/` included |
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

## Decided questions

The owner approved the three recommendations on 2026-12-05 at 09:01:

- **Q1.** A module `new Set([...])` or `new Map([...])` whose every argument is a constant is a
  constant: ALL_CAPS, in a constant file (LINT-06, LINT-07).
- **Q2.** A service domain holds one helper, `<domain>Source.helper.ts`, the name the `service`
  skill emits (ARCH-11).
- **Q3.** A golden test lints the TypeScript fences of each scaffolding skill (LINT-13), for the
  eight skills the 07:57 rule names.
- **Q4.** The LAW "Check the present before acting on a note" has no detector, so four of the
  five deliverables of 07:57 cannot apply to it: no message, no autofix, no scaffold and no
  one-file check. It ships its LAW text, its row in §21 and its paragraph under § What backs each
  LAW, as Certifipago #1003 does. Asked whether it may be held by review only, the owner answered
  on 2026-12-21 at 09:27 (translated from Spanish): "I approve it".
- **Q5.** Option C left open an object that mixes data and functions. The owner chose B on
  2026-12-13 at 10:24 (translated from Spanish): "B". An object or array that holds a function
  is behaviour: named in camelCase and left where it is; pure data is an ALL_CAPS constant in a
  `*.constant.*` file (LINT-06, LINT-07). So an ESLint rule object is no constant, and the gate
  companions' exported `CASES`, cases that hold `context` functions, become `cases`, the
  harness's contract renamed with them.
- **Q6 and Q7.** The owner answered both on 2026-12-13 at 11:29, through the Arquitecto
  (translated from Spanish): "change it to what you recommended for the t function, and apply
  what was recommended for the rest". On the translator he added, the same minute (translated
  from Spanish): "It does not keep its shape; change it to braces". An earlier relay of 11:22
  had read an approval he had not given, and he withdrew it at 11:23 (translated from
  Spanish): "I did not approve the template part, only the text".
  - **Q6, the rules' reading.** Three readings the purge measured as wrong are refined, each
    with its own case:
    - a value read from a JSON import is fixed, so `en.app.name` is an ALL_CAPS constant (LINT-07);
    - a `declare const` holds no value, so local/constant-case skips it (LINT-07);
    - a call on a binding annotated with a package's type is a call of that package, so the
      callback it takes keeps the package's signature (LINT-09).
  - **Q7, the translator.** `IAppTranslator.t` takes one object, `t({ key, params })`, like every
    other function of the template: the port of packages/i18n, both apps' adapters and every
    call site, with no exception, and the scaffolding skills and the recipe that show it.
- **Q8, the guard's scanners.** The write guard's and the no-force hook's readers are cursor
  scanners. Asked whether to rewrite them, change a rule or leave them, the owner answered on
  2026-12-15 at 19:58 (translated from Spanish): "rewrite them". They meet no-let, no-loop and
  single-object as the rules stand: regular expressions for a flat scan, `reduce` for a walk
  over a command's words, `{ at }` holders for a cursor, and the guard's
  `repeat({ bound, step })` for a scanner that must step. Asked whether `repeat`, a named helper
  that holds the iteration, may stay under the ruling of 2026-12-15 against wrapping iteration
  in a helper, he answered on 2026-12-17 at 21:30 (translated from Spanish): "yes, it stays".
  That ruling is the owner's of 2026-12-15, between 22:13 and 22:16, given for Certifipago and
  relayed by its architect (translated from Spanish): declarative code with `map`, `filter`,
  `reduce`, `flatMap` and `forEach`, never a `for`, a `while` or an index loop, and "no helper
  functions to wrap iteration". `docs/code-standards.md` § 1.1 states it.
- **Q9, a hook's entry.** `claude-hook.mjs`, the entry of each agent hook, imports no module at
  its top, so a module that fails to load cannot crash it before the `try` that turns a crash
  into a refusal and let the call through; moving its constants to a constant file would add
  such a module. On 2026-12-17 at 21:31 the owner chose to keep them in the entry as a named
  exception ("a"). On 2026-12-18 at 23:13 he replaced that (translated from Spanish): "But
  everything should work on the same standard and avoid exceptions". So there is no exception:
  each entry is a thin starter with no module constant and no static import of a guard module,
  which loads the hook's body inside one `try` and refuses the call itself when the body, or
  its constant file, fails to load; the body holds its constants in its constant file like any
  module. The starter has read no payload, so a body that cannot load is refused to the main
  session too, which the write guard asked before (GUARD-03); the owner approved that on
  2026-12-18 at 23:40 (translated from Spanish): "Yes, I approve it". An engine that crashes
  once the body runs keeps its verdicts.

- **Q10, a file of a kind nobody classified.** The delta of LINT-11 had the sweep read Python
  files; the repository tracks none and no reader took one, and the sweep dropped every file no
  reader took in silence. Asked how a language added later would be known and put in, the owner
  answered on 2026-12-21 at 17:25 (translated from Spanish): "Yes, do it, if some other language
  can be put in later". Python leaves LINT-11, and every tracked file is of a kind a reader takes
  or of one listed as not read with its reason; a file of neither fails, and names how to
  classify it.

- **Q11, a comment of CI.** The comment above the `windows-process-trees` job of
  `.github/workflows/ci.yml` still said its Windows-only cases skip on POSIX, which no case does
  since this change. That file is outside this change's `approval.json`. Asked whether this pull
  request may correct the comment, text only, the owner answered on 2026-12-21 at 18:12
  (translated from Spanish): "Yes, correct it".

## Open questions

None.

## Rule files

The rule files this change writes, which its `approval.json` lists on the owner's yes:

- `eslint.config.mjs`, `eslint.rules.mjs` and `eslint-local-rules/**`: the rules, their
  detectors, cases and fixtures.
- the gates, `scripts/verify-*`: the new scripts/verify-no-force.mjs and its test,
  `scripts/verify-structure.mjs` for ARCH-11, and every other gate script the purge of the
  hardening rules rewrites (a `let`, a loop, a constant or a parameter list).
- the contracts: `.agents/contracts/gates.json`, `.agents/contracts/architecture.json`, and
  `.agents/contracts/dependencies.json` for the tooling package's new export.
- `.claude/skills/**`: the nine scaffolding skills, `arch`, the four skills whose fences the
  sweep cannot read, and the skills' `.mjs` files the hardening rules reach.
- `AGENTS.md`, for the LAW.
- `template.manifest.json` and `knip.json`, for the owners and entries of the new files.

The no-force hook's folder, `scripts/agent-harness/no-force/`, is a locked rule path, which no
approval can cover. So the sweep imports its readers and adds nothing there. The sweep, its
constant file and its test live under `scripts/`.

## Affected specs

- harness/lint-rules (new, prefix `LINT`): added LINT-01 to LINT-13
- harness/architecture (created by #108): added ARCH-11
- `openspec/specs/harness/dependency-seams/spec.md`: modified SEAM-09
- `openspec/specs/packages/tooling/spec.md`: added TOOLING-23
- `openspec/specs/packages/i18n/spec.md`: modified I18N-12, the translator's `t` takes one
  object (Q7); modified I18N-10, the entry point also exports that object's type,
  `ITranslateParams`
- `openspec/specs/apps/mobile/spec.md`: modified MOBILE-59, the record of the sampled screens
  holds the text fields too, and the email and password fields are named by their label
- `openspec/specs/packages/supabase/spec.md`: modified SUPABASE-02, the server client takes the
  project's own cookie store, whose `setAll` takes one object, `{ cookies, headers }`
- `openspec/specs/harness/write-guard/spec.md`: modified GUARD-03, a hook body that cannot load
  is refused to everyone (Q9)
