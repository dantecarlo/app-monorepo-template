# Delta: harness/lint-rules

> **Change:** `2026-12-05-lint-hardening`
> **ID prefix:** `LINT`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`LINT`. It governs:
- the rules of this unit and their detectors under `eslint-local-rules/`;
- the constant classifier they share;
- the no-force sweep under `scripts/agent-harness/no-force/`;
- the `lint:tooling` and `verify:no-force` steps of `.agents/contracts/gates.json`.

Its `Derived from` line names `docs/code-standards.md` and `AGENTS.md`.

The ESLint config that carries these rules to every workspace stays harness/dependency-seams'
SEAM-09, which this change modifies. The two specs govern `eslint.config.mjs` and
`eslint.rules.mjs` together, as harness/dependency-seams and harness/screen-templates already do.

## ADDED Requirements

### Requirement: LINT-01 — The rules of this unit judge every source and tooling file by pattern

The ESLint config SHALL apply every rule this spec states, at `error`, to every JavaScript and
TypeScript file of `apps/*/**` and `packages/*/**` and of the root tooling: `scripts/**`,
`eslint-local-rules/**`, the `.mjs` files under `.claude/`, and the root `.mjs` files. The only
exception is what its ignore list holds: generated output, framework config files, the vendored
archify and the rule fixtures. It SHALL apply them by pattern, naming no workspace, so an app or
package added later is judged with no config change.

`pnpm lint:tooling` SHALL lint the root tooling as a step of `.agents/contracts/gates.json`, since
`turbo run lint` reaches workspaces only. It applies this unit's rules there, not the whole base
rule set.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a new app

- **GIVEN** the fixture app `eslint-local-rules/__fixtures__/apps/fixture/`, and a helper of it
  that declares a `let`
- **WHEN** ESLint lints the helper through the config built for the fixture's folder
- **THEN** `local/no-let` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the hardening rules"

#### Scenario: the root tooling

- **GIVEN** a script under `scripts/` and a rule module under `eslint-local-rules/`, each with a
  `while` loop
- **WHEN** the root tooling is linted
- **THEN** `local/no-loop` reports both at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "the root tooling is judged by the hardening rules"

#### Scenario: the gate registry

- **GIVEN** the `lint:tooling` and `verify:no-force` steps in the registry and their scripts in
  the root `package.json`
- **WHEN** the registry gate runs
- **THEN** it passes: every verify and test script is a step or listed outside
- **Test:** `scripts/validate.test.mjs` › "the registry of this repository passes its gate"

### Requirement: LINT-02 — No inline directive silences a check

The ESLint config SHALL set `linterOptions.noInlineConfig`, so no comment changes a rule. The rule
`local/no-inline-directive` SHALL report at `error` every comment that holds:
- an ESLint directive of any kind: `eslint-disable` in all its forms, `eslint-enable`, `eslint`,
  `global`, `globals`, `exported` or `eslint-env`;
- a TypeScript directive: `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`;
- a formatter directive: `prettier-ignore`;
- a coverage directive: `c8 ignore`, `v8 ignore` or `istanbul ignore`.

Its message SHALL name the fix: tune the rule, or meet the shape it asks for in one adapter
(`docs/code-standards.md` §20). Its detector SHALL be the one `verify:no-force` runs over the files
ESLint does not lint (LINT-11). `@typescript-eslint/ban-ts-comment` SHALL be off, so one rule owns
TypeScript directives.

A comment that names a directive in the middle of its prose is not a directive and passes.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an ESLint directive

- **GIVEN** a helper of the fixture app with `// eslint-disable-next-line func-style` above a
  `function` declaration
- **WHEN** ESLint lints it
- **THEN** `local/no-inline-directive` reports the comment at error, and `func-style` still
  reports the declaration
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "an inline directive is refused and silences nothing"

#### Scenario: a TypeScript or coverage directive

- **GIVEN** a file with `// @ts-expect-error`, one with `/* c8 ignore next */` and one with
  `// prettier-ignore`
- **WHEN** the rule runs on each
- **THEN** it reports each comment, naming the directive and the fix
- **Test:** `eslint-local-rules/index.test.mjs` › "a TypeScript, formatter or coverage directive is refused"

#### Scenario: prose that names a directive

- **GIVEN** a comment that reads "the gate refuses an eslint-disable comment"
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a comment that only names a directive passes"

### Requirement: LINT-03 — No JSX spread, `ui/` included

The ESLint config SHALL set `react/jsx-props-no-spreading` at `error` for every file the React
rules reach, `src/components/ui/**` included, with no override that switches it off. A block
names every prop it hands on.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a ui block that spreads

- **GIVEN** a block under the fixture app's `src/components/ui/` that renders `<View {...rest} />`
- **WHEN** ESLint lints it
- **THEN** `react/jsx-props-no-spreading` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a ui block that spreads its props is refused"

### Requirement: LINT-04 — No `let`, no `var`

The rule `local/no-let` SHALL report every `let` declaration, in production and test files alike.
Its message SHALL name the fix:
- a `const` bound to an expression: a ternary, a `reduce`, or a helper;
- a `const` holder (`{ current }`) or a closure for state that changes (the owner's decision 6).

It SHALL fix a `let` whose bindings are never reassigned into a `const`, and only that one. `no-var`
SHALL be in the base rules for every file the unit reaches.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a let

- **GIVEN** a `let` that is reassigned in a branch, and a `let` that never is
- **WHEN** the rule runs with fixes applied
- **THEN** it reports both, and the fix rewrites only the second to `const`
- **Test:** `eslint-local-rules/index.test.mjs` › "a let is refused, and one never reassigned is fixed to const"

#### Scenario: a var

- **GIVEN** a script under `scripts/` that declares a `var`
- **WHEN** the root tooling is linted
- **THEN** `no-var` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a var is refused in every file"

### Requirement: LINT-05 — No loop statement

The rule `local/no-loop` SHALL report every loop statement, in production and test files alike:
`for`, `for...in`, `for...of`, `for await...of`, `while` and `do...while`. Its message SHALL name
the fix:
- an array method: `map`, `filter`, `reduce`, `flatMap` or `Array.from`;
- an early exit through `find`, `some` or `every` (the owner's decision 5);
- `reduce` for a walk that must visit every element, such as a constant-time comparison;
- the tooling package's sequential runner for a sequential `await` (TOOLING-23).

It is the one rule over loops; no `no-restricted-syntax` selector repeats it.

**Evidence:** written at apply time, when the code exists.

#### Scenario: every loop shape

- **GIVEN** one file per loop shape
- **WHEN** the rule runs
- **THEN** it reports each loop, naming the shape and its replacement
- **Test:** `eslint-local-rules/index.test.mjs` › "every loop statement is refused"

#### Scenario: the replacements

- **GIVEN** a `reduce`, a `find` with an early exit, `Array.from({ length })` and a call of the
  sequential runner
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "an array method or the sequential runner passes"

### Requirement: LINT-06 — A module constant lives in a constant file

The rule `local/constant-placement` SHALL report a module-scope `const` that the constant
classifier calls a constant when it is declared in a production file that is not a constant file.
Constant files are `*.constant.ts`, `*.constant.mjs` and `*.style.ts` (the owner's decision 2). Its
message SHALL name the file to move it to: `<name>.constant.ts`, or `<name>.constant.mjs` for a
script, beside its owner (decision 7).

The classifier SHALL follow the owner's decision 1 and option C:
- **A constant:** a data literal, a literal that holds a call, an alias of a constant, an
  expression of constants only, and a path built only from constants and `import.meta.url`.
- **Not a constant:** a call result, a property of a call result, a function, and an object
  made only of functions, which is a service.

Test files keep their fixtures (decision 3): this rule does not judge a test or a `*.cases.mjs`
file. A framework constant passes by name, only in the route files of its framework (decision 9):
- Next's route segment config, `metadata` and `viewport` under `src/app/`;
- `config` in a Next middleware or proxy;
- Expo Router's `unstable_settings`.

The rule replaces the constant half of `local/suffix-contract`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a constant outside a constant file

- **GIVEN** a helper that declares `const RETRY_LIMIT = 3` at module scope
- **WHEN** the rule runs
- **THEN** it reports it, naming the helper's `.constant.ts` beside it
- **Test:** `eslint-local-rules/index.test.mjs` › "a module constant outside a constant file is refused"

#### Scenario: option C

- **GIVEN** at module scope of a helper: `createClient()`, `{ retry: backoff() }`,
  `getConfig().name`, and an object made only of arrow functions
- **WHEN** the rule runs
- **THEN** it reports only the object literal that holds a call
- **Test:** `eslint-local-rules/index.test.mjs` › "the constant classifier follows option C"

#### Scenario: a path constant of a script

- **GIVEN** a script under `scripts/` with `const ROOT = fileURLToPath(new URL('..', import.meta.url))`
- **WHEN** the root tooling is linted
- **THEN** the rule reports it, naming the script's `.constant.mjs`
- **Test:** `eslint-local-rules/index.test.mjs` › "a path constant of a script moves to its constant file"

#### Scenario: framework constants

- **GIVEN** a route entry under `src/app/` that exports `revalidate` and `metadata`, and a helper
  that exports the same two names
- **WHEN** the rule runs on each
- **THEN** the route entry passes and the helper is reported
- **Test:** `eslint-local-rules/index.test.mjs` › "framework constants pass by name in their route files only"

#### Scenario: a test keeps its fixtures

- **GIVEN** a test file that declares a fixture object at module scope
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a test keeps its fixtures"

### Requirement: LINT-07 — A fixed value is ALL_CAPS, a value made at run time is camelCase

The rule `local/constant-case` SHALL read every module-scope `const` of every file through the
classifier of LINT-06:
- a binding the classifier calls a constant is named in `ALL_CAPS` (`SCREAMING_SNAKE_CASE`);
- any other value binding is named in camelCase, or PascalCase for a component.

The framework names of LINT-06 keep the name their framework dictates. Its message SHALL name the
case to use. It SHALL fix a binding no other module imports, renaming its references in the file,
and only offer a suggestion for an exported one.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the two cases

- **GIVEN** `const defaultTheme = { mode: 'light' }` and `const QUERY_CLIENT = createQueryClient()`
- **WHEN** the rule runs with fixes applied
- **THEN** it reports both, renames the first to `DEFAULT_THEME` with its references, and asks for
  camelCase on the second
- **Test:** `eslint-local-rules/index.test.mjs` › "a fixed value is ALL_CAPS and a value made at run time camelCase"

#### Scenario: a framework constant

- **GIVEN** a route entry that exports `metadata` and `viewport`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a framework constant keeps the name its framework dictates"

### Requirement: LINT-08 — Every type lives in a type file

The rule `local/type-placement` SHALL report every `interface`, `type` alias and `enum` declared
in a TypeScript file other than a `*.type.ts` or a declaration file (`.d.ts`, `.d.mts`). It reads
every file: views, hooks, constants, schemas, helpers, stores, adapters and tests.

A type derived from a constant or a schema moves too: its type file reaches the value with
`import type`.

Its message SHALL name the `.type.ts` of the file's block or name. The rule replaces
`local/suffix-contract`, which is removed: its type half is this rule, and its constant half is
LINT-06.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a type outside a type file

- **GIVEN** an interface in a component, a type alias in a store and an enum in a constant file
- **WHEN** the rule runs on each
- **THEN** it reports all three, naming the type file to move each to
- **Test:** `eslint-local-rules/index.test.mjs` › "a type outside a type file is refused, a view included"

#### Scenario: a derived type

- **GIVEN** a type file declaring `type StatusType = (typeof STATUS)[keyof typeof STATUS]` with
  `import type { STATUS }` from its constant file, and the same alias declared in the constant
  file
- **WHEN** the rule runs on each
- **THEN** the type file passes and the constant file is reported
- **Test:** `eslint-local-rules/index.test.mjs` › "a type derived from a constant lives in the type file"

#### Scenario: a declaration file

- **GIVEN** a `.d.ts` that declares a module augmentation
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a declaration file holds types"

### Requirement: LINT-09 — Every function of ours takes one object

The rule `local/single-object-params` SHALL report at `error`, in every file the unit reaches,
tests and `.mjs` included, a function whose parameter list is anything but empty or one
destructured object, a single positional parameter included.

A positional parameter SHALL pass only where its signature is dictated by its caller:
- **by callee:** a callback handed to an array, iterator, promise or `Array.from` method; to
  `replace` or `replaceAll`; to `sort` or `toSorted`; as the body of a `test.each` or
  `describe.each` row; to an event emitter's `on`, `once`, `off` or `addEventListener`; or to a
  stream's `write`;
- **by JSX attribute:** a function that is the value of a JSX attribute;
- **by a package's type:** a function typed by, returned to or handed to a type or call imported
  from a package in the same file, when that file lies inside the package's seam in
  `.agents/contracts/dependencies.json` (Certifipago #960, by place and type).

It SHALL keep no list of names: `THIRD_PARTY_CALLBACK_NAMES` and `EVENT_PARAM_RE` go. Its message
SHALL name the fix: `({ a, b }: IName) =>` at the declaration, and `{ a, b }` at each call.

**Evidence:** written at apply time, when the code exists.

#### Scenario: positional parameters

- **GIVEN** `const total = (a: number, b: number) => a + b` and `const double = (n: number) => n * 2`
- **WHEN** the rule runs
- **THEN** it reports both
- **Test:** `eslint-local-rules/index.test.mjs` › "a positional parameter is refused, one alone included"

#### Scenario: a shape its callee dictates

- **GIVEN** `items.map((item, index) => …)`, `text.replace(PATTERN, (match) => …)`,
  `rows.toSorted((left, right) => …)`, `test.each(ROWS)('%s', (name, value) => …)` and
  `emitter.on('data', (chunk) => …)`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a callback whose shape its callee dictates passes"

#### Scenario: a JSX handler

- **GIVEN** `onChangeText={(text) => setQuery({ text })}` on an element
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a function that is a JSX attribute value passes"

#### Scenario: a vendor's signature, by place and type

- **GIVEN** a cookie adapter typed by a type imported from `@supabase/ssr`, whose `setAll` takes one
  positional parameter, first in a file of that package's seam, then in a screen
- **WHEN** the rule runs on each
- **THEN** the seam file passes and the screen is reported
- **Test:** `eslint-local-rules/index.test.mjs` › "a vendor-dictated signature passes only inside the vendor's seam"

### Requirement: LINT-10 — A `test.each` title names its row

The rule `local/test-each-title` SHALL report a `test.each`, `it.each` or `describe.each` whose
title is a string literal with neither a printf placeholder (`%s`, `%d`, `%i`, `%f`, `%j`, `%o`,
`%#`) nor a `$name`. A title that is not a literal is not judged. Its message SHALL name both
shapes the owner allowed:
- `'%s'`, with the name as the row's first element;
- a descriptive title with a placeholder.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a title with no placeholder

- **GIVEN** `test.each(ROWS)('parses the row', …)`
- **WHEN** the rule runs
- **THEN** it reports the title
- **Test:** `eslint-local-rules/index.test.mjs` › "a test.each title with no placeholder is refused"

#### Scenario: the allowed titles

- **GIVEN** `'%s'`, `'parses %s as %d'`, `'parses $name'` and a title held in a variable
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a title with a placeholder, a $name or no literal passes"

### Requirement: LINT-11 — No tracked file forces or skips a check

`pnpm verify:no-force` SHALL read every file `git ls-files` lists and exit 1 naming each `path:line`
that does what the LAW "A check is never forced or skipped" forbids. It reads:
- **Commands:** shell scripts, git hooks, the `run` steps of CI workflows, the `scripts` of
  every `package.json`, PowerShell and Python files, and the fenced blocks of the Markdown files
  tagged as a shell. Each is read with the no-force hook's own readers, `bashForce` and
  `powershellForce` of `scripts/agent-harness/no-force/command.mjs`, so the hook and the sweep
  share one definition.
- **Workflows:** `continue-on-error`.
- **Shell:** an `|| true` that swallows a failure.
- **Code:** in JavaScript and TypeScript, a `force: true` property, a forcing option or
  `HUSKY: '0'` in an argument list or environment handed to a process call, and a skipped or
  `todo` test.
- **Directives:** the inline directives of LINT-02, in the files ESLint does not lint.

It SHALL fail closed: a command it cannot read is a finding naming its fence or line.

The registered exceptions of `AGENTS.md` pass, each only in its own file:
- `taskkill /T /F` and `taskkill /F /PID` under `scripts/agent-harness/reaper/` and in
  `packages/tooling/src/process-tree.mjs`;
- the archify preview's `force: true` in `.claude/skills/archify/bin/preview.mjs`.

The sweep reads them from its constant file, which a test holds equal to the LAW's text.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a CI step, a package script and a shell script

- **GIVEN** a workflow step with `continue-on-error: true`, a `package.json` script running
  `git push --force`, and a shell script ending a command with `|| true`
- **WHEN** the sweep runs
- **THEN** it names all three and exits 1
- **Test:** `scripts/agent-harness/no-force/sweep.test.mjs` › "a workflow, a package script and a shell script are read"

#### Scenario: a doc fence

- **GIVEN** a Markdown file with a `bash` fence that runs `git commit --no-verify`, and a fence
  whose command holds a `<file>` redirection placeholder
- **WHEN** the sweep runs
- **THEN** it names the first as a skip and the second as unreadable, and exits 1
- **Test:** `scripts/agent-harness/no-force/sweep.test.mjs` › "a doc fence is read like a command, and one it cannot read fails closed"

#### Scenario: code

- **GIVEN** `rmSync(path, { recursive: true, force: true })`, a `spawn` of git with `['push', '--force']`,
  and a `test.skip`
- **WHEN** the sweep runs
- **THEN** it names all three
- **Test:** `scripts/agent-harness/no-force/sweep.test.mjs` › "a force or skip in code is refused"

#### Scenario: the registered exceptions

- **GIVEN** `taskkill /T /F` in `scripts/agent-harness/reaper/platform.mjs`, and the same command
  in another script
- **WHEN** the sweep runs
- **THEN** it names only the second, and its exception list equals the registered exceptions of
  `AGENTS.md`
- **Test:** `scripts/agent-harness/no-force/sweep.test.mjs` › "the registered exceptions pass only where AGENTS.md registers them"

#### Scenario: this repository

- **GIVEN** this repository's tracked files
- **WHEN** the sweep runs
- **THEN** it reports nothing and exits 0
- **Test:** `scripts/agent-harness/no-force/sweep.test.mjs` › "the sweep finds nothing in this repository"

### Requirement: LINT-12 — Every rule of this unit names its fix and has its recipe

Every rule of this unit SHALL carry a `meta.docs.url` pointing at its section of
`docs/code-standards.md`. That section SHALL hold a wrong and a right fenced example and name the
one-file check, `pnpm exec eslint <path>`, run from the repository root.

Every message of every rule SHALL name the change that fixes it. A rule SHALL offer an autofix only
where the rewrite keeps behaviour, as LINT-04 and LINT-07 state.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the rules of this unit

- **GIVEN** every rule this spec states
- **WHEN** the test reads each rule's `meta` and the section its URL names
- **THEN** every rule has a URL, every section has a wrong and a right fence and the one-file
  check, and no message is empty of a fix
- **Test:** `eslint-local-rules/index.test.mjs` › "every hardening rule names its fix and its recipe"
