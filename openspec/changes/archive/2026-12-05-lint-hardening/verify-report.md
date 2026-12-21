# Verify report: 2026-12-05-lint-hardening

> **Verified:** 2026-12-21 at `2fd38e5e`

## Scenarios

Each row was matched to its passing line in a run's own output: 129 of 129.

- The 118 rows whose test is a `node --test` suite ran at `2fd38e5e`, one suite at a time:
  `eslint-local-rules/index.test.mjs` (443 tests), `scripts/verify-no-force.test.mjs` (63),
  `scripts/verify-structure.test.mjs` (14), `scripts/docs-generate.test.mjs` (17),
  `scripts/validate.test.mjs` (42), `write-guard:test` (1,932) and the tooling package's suite (51).
- The 11 rows whose test is a Vitest file, of `apps/mobile`, `packages/i18n` and
  `packages/supabase`, ran in the `validate` job of CI on `75b4f455`. No file of `apps/` or
  `packages/` changed between that commit and `2fd38e5e`.

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| MOBILE-59 | the messages behind the text | `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages" | green |
| MOBILE-59 | the copy of each language | `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the copy its catalog holds, in both languages" | green |
| ARCH-11 | the apps of this repository | `scripts/verify-structure.test.mjs` › "the blocks of this repository hold one helper each at most" | green |
| ARCH-11 | two helpers, or a helper named after something else | `scripts/verify-structure.test.mjs` › "a block with two helpers or a helper named after something else is refused" | green |
| ARCH-11 | a hook block | `scripts/verify-structure.test.mjs` › "a hook is a block whose one helper is named after it" | green |
| ARCH-11 | the doc | `scripts/docs-generate.test.mjs` › "the src tree lists the one helper of every block layer" | green |
| SEAM-09 | the base rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the base rules" | green |
| SEAM-09 | the React rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app that declares react inherits the React rules" | green |
| SEAM-09 | the filename rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the filename and folder rules" | green |
| SEAM-09 | the styling pillar | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the styling pillar" | green |
| SEAM-09 | the logic-in-hook rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the logic-in-hook rules" | green |
| SEAM-09 | the placement rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the placement rules" | green |
| SEAM-09 | the dependency seam | `eslint-local-rules/dependency-seam.cases.mjs` › "a new app under apps/ inherits the rule with no config change" | green |
| SEAM-09 | no block names an app | `eslint-local-rules/eslint-config.cases.mjs` › "no ESLint config or rule names an app" | green |
| LINT-01 | a new app | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the hardening rules" | green |
| LINT-01 | the root tooling | `eslint-local-rules/eslint-config.cases.mjs` › "the root tooling is judged by the hardening rules" | green |
| LINT-01 | an end-to-end test | `eslint-local-rules/eslint-config.cases.mjs` › "an end-to-end test is judged by the hardening rules" | green |
| LINT-01 | the gate registry | `scripts/validate.test.mjs` › "the registry of this repository passes its gate" | green |
| LINT-02 | an ESLint directive | `eslint-local-rules/eslint-config.cases.mjs` › "an inline directive is refused and silences nothing" | green |
| LINT-02 | an ESLint directive | `eslint-local-rules/no-inline-directive.cases.mjs` › "an ESLint directive of any kind is refused" | green |
| LINT-02 | a TypeScript or coverage directive | `eslint-local-rules/no-inline-directive.cases.mjs` › "a TypeScript, formatter or coverage directive is refused" | green |
| LINT-02 | a directive on the last line of a block comment | `eslint-local-rules/no-inline-directive.cases.mjs` › "a directive on the last line of a block comment is refused, as TypeScript obeys it" | green |
| LINT-02 | a directive on the last line of a block comment | `scripts/verify-no-force.test.mjs` › "a directive on the last line of a block comment is refused" | green |
| LINT-02 | prose that names a directive | `eslint-local-rules/no-inline-directive.cases.mjs` › "a comment that only names a directive passes" | green |
| LINT-03 | a ui block that spreads | `eslint-local-rules/eslint-config.cases.mjs` › "a ui block that spreads its props is refused" | green |
| LINT-03 | the plugin's rule and this one | `eslint-local-rules/no-jsx-spread.cases.mjs` › "reports what the plugin's rule reports: ${name}" | green |
| LINT-04 | a let | `eslint-local-rules/no-let.cases.mjs` › "a let is refused, and one never reassigned is fixed to const" | green |
| LINT-04 | a var | `eslint-local-rules/eslint-config.cases.mjs` › "the root tooling is judged by the hardening rules" | green |
| LINT-05 | every loop shape | `eslint-local-rules/no-loop.cases.mjs` › "a ${LOOP_FIXES[type].shape} is refused" | green |
| LINT-05 | every loop shape | `eslint-local-rules/no-loop.cases.mjs` › "a loop that awaits in sequence names the sequential runner" | green |
| LINT-05 | the replacements | `eslint-local-rules/no-loop.cases.mjs` › "an array method or the sequential runner passes" | green |
| LINT-05 | the replacements | `eslint-local-rules/no-loop.cases.mjs` › "awaits chained through a reduce pass, with no import" | green |
| LINT-05 | the replacement an app can write | `eslint-local-rules/eslint-config.cases.mjs` › "an app awaits in sequence with a reduce, not with the tooling runner" | green |
| LINT-06 | a constant outside a constant file | `eslint-local-rules/constant-rules.cases.mjs` › "a module constant outside a constant file is refused" | green |
| LINT-06 | a constant outside a constant file | `eslint-local-rules/constant-rules.cases.mjs` › "each constant of one declaration is refused, a leading underscore included" | green |
| LINT-06 | a constant outside a constant file | `eslint-local-rules/constant-rules.cases.mjs` › "a constant inside a function is local to it" | green |
| LINT-06 | option C | `eslint-local-rules/constant-rules.cases.mjs` › "the constant classifier follows option C" | green |
| LINT-06 | behaviour and state | `eslint-local-rules/constant-rules.cases.mjs` › "an object that holds a function is behaviour, not a constant" | green |
| LINT-06 | behaviour and state | `eslint-local-rules/constant-rules.cases.mjs` › "a literal the module writes into is state, not a constant" | green |
| LINT-06 | an object of imports | `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported functions is behaviour, read from their names" | green |
| LINT-06 | an object of imports | `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported constants is a constant" | green |
| LINT-06 | an object of imports | `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported functions is named in camelCase" | green |
| LINT-06 | an object of imports | `eslint-local-rules/constant-rules.cases.mjs` › "an import whose name is neither case says nothing, and its object stays a constant" | green |
| LINT-06 | a path constant of a script | `eslint-local-rules/constant-rules.cases.mjs` › "a path constant of a script moves to its constant file" | green |
| LINT-06 | framework constants | `eslint-local-rules/constant-rules.cases.mjs` › "framework constants pass by name in their route files" | green |
| LINT-06 | framework constants | `eslint-local-rules/constant-rules.cases.mjs` › "a framework name passes in the file its framework reads: ${why}" | green |
| LINT-06 | framework constants | `eslint-local-rules/constant-rules.cases.mjs` › "framework names outside a route file are refused" | green |
| LINT-06 | framework constants | `eslint-local-rules/constant-rules.cases.mjs` › "a framework name passes nowhere else: ${why}" | green |
| LINT-06 | a test keeps its fixtures | `eslint-local-rules/constant-rules.cases.mjs` › "a test keeps its fixtures" | green |
| LINT-07 | the two cases | `eslint-local-rules/constant-rules.cases.mjs` › "a fixed value is ALL_CAPS and a value made at run time camelCase" | green |
| LINT-07 | a framework constant | `eslint-local-rules/constant-rules.cases.mjs` › "a framework constant keeps the name its framework dictates" | green |
| LINT-07 | a value read from JSON, and a declaration with no value | `eslint-local-rules/constant-rules.cases.mjs` › "a value read from a JSON import is fixed" | green |
| LINT-07 | a value read from JSON, and a declaration with no value | `eslint-local-rules/constant-rules.cases.mjs` › "a declare const holds no value and is skipped" | green |
| LINT-08 | a type outside a type file | `eslint-local-rules/type-and-title.cases.mjs` › "a type outside a type file is refused, a view included" | green |
| LINT-08 | a type outside a type file | `eslint-local-rules/type-and-title.cases.mjs` › "a type in a store is refused" | green |
| LINT-08 | a type outside a type file | `eslint-local-rules/type-and-title.cases.mjs` › "an enum in a constant file is refused" | green |
| LINT-08 | a derived type | `eslint-local-rules/type-and-title.cases.mjs` › "a type derived from a constant lives in the type file" | green |
| LINT-08 | a derived type | `eslint-local-rules/type-and-title.cases.mjs` › "a type derived from a constant outside the type file is refused" | green |
| LINT-08 | a declaration file | `eslint-local-rules/type-and-title.cases.mjs` › "a declaration file holds types" | green |
| LINT-09 | positional parameters | `eslint-local-rules/single-object-params.cases.mjs` › "a positional parameter is refused, one alone included" | green |
| LINT-09 | a callback handed to a call of ours | `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call of ours is refused" | green |
| LINT-09 | a callback handed to a call of ours | `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call of a workspace package is refused" | green |
| LINT-09 | a callback handed to a call of ours | `eslint-local-rules/single-object-params.cases.mjs` › "a JSDoc type of our own, relative or of a workspace package, dictates nothing" | green |
| LINT-09 | a callback handed to a call of ours | `eslint-local-rules/single-object-params.cases.mjs` › "a name called directly anywhere takes one object" | green |
| LINT-09 | a shape its callee dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a callback whose shape its callee dictates passes" | green |
| LINT-09 | a JSX handler | `eslint-local-rules/single-object-params.cases.mjs` › "a function that is a JSX attribute value passes" | green |
| LINT-09 | a package's type or call | `eslint-local-rules/single-object-params.cases.mjs` › "a function typed by or handed to a package export passes" | green |
| LINT-09 | a package's type or call | `eslint-local-rules/single-object-params.cases.mjs` › "a rule module typed by its package type passes" | green |
| LINT-09 | a package's type or call | `eslint-local-rules/single-object-params.cases.mjs` › "a name used only where its caller dictates passes" | green |
| LINT-09 | a call on a binding typed by a package | `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call on a package-typed binding passes" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a type predicate keeps the parameter it names" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a setter keeps the one parameter the language gives it" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a route export its framework reads by name passes" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a middleware keeps the signature its framework calls" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "an Expo Router API route keeps the signature its framework calls" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a class a mock factory returns keeps its vendor constructor" | green |
| LINT-09 | a signature the language, a framework or a vendor dictates | `eslint-local-rules/single-object-params.cases.mjs` › "a vendor stand-in keeps its vendor\'s signatures" | green |
| LINT-10 | a title with no placeholder | `eslint-local-rules/type-and-title.cases.mjs` › "a test.each title with no placeholder is refused" | green |
| LINT-10 | every shape of a table and of a title | `eslint-local-rules/type-and-title.cases.mjs` › "the table method is read in every shape: ${shape}" | green |
| LINT-10 | every shape of a table and of a title | `eslint-local-rules/type-and-title.cases.mjs` › "the title is read however it is written: ${shape}" | green |
| LINT-10 | the allowed titles | `eslint-local-rules/type-and-title.cases.mjs` › "a title with a placeholder, a $name or no literal passes" | green |
| LINT-10 | the allowed titles | `eslint-local-rules/type-and-title.cases.mjs` › "a row number, a placeholder in a constant and a title no one can read here pass" | green |
| LINT-11 | a CI step, a package script and a shell script | `scripts/verify-no-force.test.mjs` › "a workflow, a package script and a shell script are read" | green |
| LINT-11 | a doc fence | `scripts/verify-no-force.test.mjs` › "a doc fence is read like a command, and one it cannot read fails closed" | green |
| LINT-11 | code | `scripts/verify-no-force.test.mjs` › "a force or skip in code is refused" | green |
| LINT-11 | every spelling | `scripts/verify-no-force.test.mjs` › "a command is read however it is written: ${why}" | green |
| LINT-11 | every spelling | `scripts/verify-no-force.test.mjs` › "a skipped test is refused however it is spelled: ${spelling}" | green |
| LINT-11 | every spelling | `scripts/verify-no-force.test.mjs` › "a test switched off by its options is refused: ${why}" | green |
| LINT-11 | a JSON file | `scripts/verify-no-force.test.mjs` › "a JSON file that does not parse fails closed" | green |
| LINT-11 | a JSON file | `scripts/verify-no-force.test.mjs` › "a JSON config with comments is read" | green |
| LINT-11 | the registered exceptions | `scripts/verify-no-force.test.mjs` › "the registered exceptions pass only where AGENTS.md registers them" | green |
| LINT-11 | where a finding is | `scripts/verify-no-force.test.mjs` › "a finding names its file and the line the force is on" | green |
| LINT-11 | the SDD config | `scripts/verify-no-force.test.mjs` › "the SDD config is read: every command an agent runs from it" | green |
| LINT-11 | a file of a kind nobody classified | `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a Python script" | green |
| LINT-11 | a file of a kind nobody classified | `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a file with no extension" | green |
| LINT-11 | a file of a kind nobody classified | `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified is named, with how to classify it" | green |
| LINT-11 | a file of a kind nobody classified | `scripts/verify-no-force.test.mjs` › "--path on a file of a kind nobody classified gives the gate's own message" | green |
| LINT-11 | a file of a kind nobody classified | `scripts/verify-no-force.test.mjs` › "an absolute path inside the repository is classified as the path it has there" | green |
| LINT-11 | the kinds | `scripts/verify-no-force.test.mjs` › "every tracked file of this repository is read or listed as not read" | green |
| LINT-11 | the kinds | `scripts/verify-no-force.test.mjs` › "no kind of the sweep takes every file" | green |
| LINT-11 | the kinds | `scripts/verify-no-force.test.mjs` › "a kind listed as not read passes, with or without a file of it in the tree" | green |
| LINT-11 | nothing to read | `scripts/verify-no-force.test.mjs` › "a git that fails is no clean sweep" | green |
| LINT-11 | nothing to read | `scripts/verify-no-force.test.mjs` › "a git that lists no file is no clean sweep" | green |
| LINT-11 | nothing to read | `scripts/verify-no-force.test.mjs` › "--path with a file no reader takes, or with none, is no clean sweep" | green |
| LINT-11 | this repository | `scripts/verify-no-force.test.mjs` › "the sweep finds nothing in this repository" | green |
| LINT-11 | this repository | `scripts/verify-no-force.test.mjs` › "the sweep of a git hook reads this repository, not the one GIT_DIR names" | green |
| LINT-12 | a message names the fix and where it goes | `eslint-local-rules/hardening.cases.mjs` › "every hardening message names the fix and where it goes" | green |
| LINT-12 | a fix leaves nothing to report | `eslint-local-rules/hardening.cases.mjs` › "every hardening fix leaves code its rule no longer reports" | green |
| LINT-12 | the recipes | `eslint-local-rules/hardening.cases.mjs` › "every hardening rule has its recipe, and the arch skill points to it" | green |
| LINT-12 | the one-file check | `scripts/verify-no-force.test.mjs` › "one file is checked with --path, and the doc names the one-file checks" | green |
| LINT-13 | the nine skills | `eslint-local-rules/scaffolds.cases.mjs` › "every scaffolding skill fence passes the hardening rules" | green |
| LINT-13 | a fence that breaks a rule | `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that breaks a hardening rule fails the golden test" | green |
| LINT-13 | a fence with no file | `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that names no file fails closed" | green |
| GUARD-03 | every cell of the decision table | `scripts/agent-harness/write-guard/decide.test.mjs` › "no cell of the table ever allows" | green |
| GUARD-03 | an unreadable policy | `scripts/agent-harness/write-guard/decide.test.mjs` › "an unreadable policy asks the main session and refuses a read-only agent" | green |
| GUARD-03 | an engine that cannot load | `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: an engine that fails to load asks the main session and refuses the validator" | green |
| GUARD-03 | a hook body that cannot load | `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: a hook whose ${module} cannot load refuses every caller, naming the error and the recovery" | green |
| I18N-10 | an app imports the package | `packages/i18n/src/__tests__/index.test.ts` › "the entry point exposes the language contract and the translator types" | green |
| I18N-10 | the catalog shape stays inside the package | `packages/i18n/src/__tests__/index.test.ts` › "the entry point exports no catalog shape, only the types above" | green |
| I18N-12 | a leaf of the English catalog | `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "a key is a dot-separated path to a leaf of the English catalog" | green |
| I18N-12 | one object | `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "t takes one object, its key and its params" | green |
| I18N-12 | a namespace or an unknown path | `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "a namespace or a path the catalog lacks is not a key" | green |
| I18N-12 | a key that arrives as a string | `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "has narrows a string to a key" | green |
| SUPABASE-02 | a browser client | `packages/supabase/src/__tests__/client.adapter.test.ts` › "creates the client for the URL and anon key it is handed" | green |
| SUPABASE-02 | a server client | `packages/supabase/src/__tests__/server.adapter.test.ts` › "creates the SSR client over the cookie store it is handed" | green |
| SUPABASE-02 | the session's cookies are written | `packages/supabase/src/__tests__/server.adapter.test.ts` › "hands the store the cookies and headers the SDK sets, as one object" | green |
| TOOLING-23 | in order, one at a time | `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "items run one at a time, in order, and resolve in item order" | green |
| TOOLING-23 | a failure | `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "the first failure rejects and starts no later item" | green |
| TOOLING-23 | nothing to run | `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "no items resolve to no results" | green |

## Gate

- `pnpm validate`: exit 0 in CI on `75b4f455`, 2026-12-20, 90 of 90 steps: 4,598 `node --test`
  tests, and 336 Vitest files with 1,389 tests, none failing. The nine jobs of that run passed:
  `validate`, `commitlint`, `e2e`, `mobile-web`, `responsive`, `web-render`, `mobile-export`,
  `expo-health` and `windows-process-trees`. The result was read on 2026-12-20 at 14:11 and again
  on 2026-12-21.
- What came after `75b4f455` is the LAW of T19, the closed kinds of T33 and the docs. CI runs on the
  archive once more. Before it, the `node --test` suites the deltas cite ran at `2fd38e5e`, as
  above; the gate was not run whole on a developer machine.

## Compared with main

The purge rewrote readers whose answers must not change, so each was run beside its version on
main:

- Both agent hooks give the same verdict on 240,000 random commands, and a second comparison, made
  by the reviewer, found no difference over 59,723 commands.
- The pgTAP reader gives the same result on 300,000 random files.
- `local/no-inline-directive` and the force sweep find every directive TypeScript obeys: 37,958 of
  199,216 random comments, none missed.
- Every reader of both hooks costs in proportion to its command: `cost.test.mjs` counts the work and
  fails 15 planted readers that do not.

## Not verified

- `scripts/supabase-test-db.mjs` was linted and syntax-checked only, never run: it needs a live
  database.
- `e2e/visual.e2e.ts`, whose loops became array methods, runs only under the opt-in `visual`
  project, which no CI job selects.
- The content of the two `.env.example` files was not checked: the sweep lists them as not read,
  and no tool of this session could open them. A `HUSKY=0` written there is not seen.
- The LAW "Check the present before acting on a note" has no check, on the owner's word (Q4).
- The reasons of the kinds the sweep lists as not read are review's to judge; no gate reads them.
