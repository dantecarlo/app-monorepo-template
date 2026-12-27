# harness/lint-rules — living spec

> **Governs:** `eslint-local-rules/no-inline-directive.rule.mjs`, `eslint-local-rules/no-inline-directive.cases.mjs`, `eslint-local-rules/inline-directive.detect.mjs`, `eslint-local-rules/inline-directive.constant.mjs`, `eslint-local-rules/no-jsx-spread.rule.mjs`, `eslint-local-rules/no-jsx-spread.cases.mjs`, `eslint-local-rules/no-let.rule.mjs`, `eslint-local-rules/no-let.cases.mjs`, `eslint-local-rules/no-loop.rule.mjs`, `eslint-local-rules/no-loop.constant.mjs`, `eslint-local-rules/no-loop.cases.mjs`, `eslint-local-rules/constant-classifier.detect.mjs`, `eslint-local-rules/constant-classifier.constant.mjs`, `eslint-local-rules/constant-rules.detect.mjs`, `eslint-local-rules/constant-rules.constant.mjs`, `eslint-local-rules/constant-rules.cases.mjs`, `eslint-local-rules/constant-placement.rule.mjs`, `eslint-local-rules/constant-case.rule.mjs`, `eslint-local-rules/type-placement.rule.mjs`, `eslint-local-rules/type-placement.detect.mjs`, `eslint-local-rules/type-placement.constant.mjs`, `eslint-local-rules/single-object-params.rule.mjs`, `eslint-local-rules/single-object-params.detect.mjs`, `eslint-local-rules/single-object-params.constant.mjs`, `eslint-local-rules/single-object-params.cases.mjs`, `eslint-local-rules/test-each-title.rule.mjs`, `eslint-local-rules/test-each-title.constant.mjs`, `eslint-local-rules/type-and-title.cases.mjs`, `eslint-local-rules/hardening.cases.mjs`, `eslint-local-rules/scaffolds.cases.mjs`, `eslint-local-rules/scaffolds.constant.mjs`, `scripts/verify-no-force.mjs`, `scripts/verify-no-force.detect.mjs`, `scripts/verify-no-force.constant.mjs`, `scripts/verify-no-force.test.mjs`
> **ID prefix:** `LINT`
> **Derived from:** `docs/code-standards.md`, `AGENTS.md`
> **Verified against the code:** 2026-12-27 at `c919ce82`

## Purpose

The hardening rules hold every file of the repository to one standard, with no exclusion and no
allowlist: no comment silences a check, no JSX spreads its props, no `let` and no loop statement,
every module constant in a constant file and named in ALL_CAPS, every type in a type file, every
function of ours on one object, and every table of tests naming its row. A sweep refuses a force
or a skip written in any tracked file, and fails on a file of a kind it neither reads nor lists
as not read. Each rule ships a message that names its fix, a recipe and a one-file check, and the
scaffolding skills emit code that passes it. The config that carries the rules to each workspace
is harness/dependency-seams' (SEAM-09); the layer contract and its helper menu are
harness/architecture's (ARCH-11).

## Requirements

### Requirement: LINT-01 — The rules of this unit judge every source and tooling file by pattern

The ESLint config SHALL apply every rule this spec states, at `error`, to every JavaScript and
TypeScript file of `apps/*/**` and `packages/*/**`, of the root tooling (`scripts/**`,
`eslint-local-rules/**`, the `.mjs` files under `.claude/`, and the root `.mjs` files) and of the
end-to-end tests, `e2e/**`. The only exception is what its ignore list holds: generated output,
framework config files, the vendored archify and the rule fixtures. It SHALL apply them by pattern,
naming no workspace, so an app or package added later is judged with no config change.

`pnpm lint:tooling` SHALL lint the root tooling and `e2e/` as a step of
`.agents/contracts/gates.json`, since `turbo run lint` reaches workspaces only. It applies this
unit's rules there, not the whole base rule set. A project with no `e2e/` folder SHALL pass the
step.

**Evidence:** `eslint-local-rules/rule-sets.constant.mjs:510-518`, `eslint-local-rules/rule-sets.constant.mjs:534-537`, `eslint.config.mjs:378`, `package.json:52`, `.agents/contracts/gates.json:152`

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

#### Scenario: an end-to-end test

- **GIVEN** a Playwright test under `e2e/` with a `for...of` loop
- **WHEN** ESLint lints it
- **THEN** `local/no-loop` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "an end-to-end test is judged by the hardening rules"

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
- a TypeScript directive: `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`, the first two also on
  the last line of a block comment, JSDoc or not, where TypeScript obeys them whatever the lines
  above say;
- a formatter directive: `prettier-ignore`;
- a coverage directive: `c8 ignore`, `v8 ignore`, `istanbul ignore`, or Node's
  `node:coverage disable`, `enable` and `ignore`.

Its message SHALL name the fix: tune the rule, or meet the shape it asks for in one adapter
(`docs/code-standards.md` §20). Its detector SHALL be the one `verify:no-force` runs over the files
ESLint does not lint (LINT-11). `@typescript-eslint/ban-ts-comment` SHALL be off, so one rule owns
TypeScript directives.

A comment that names a directive in the middle of its prose is not a directive and passes.

**Evidence:** `eslint.config.mjs:251`, `eslint-local-rules/no-inline-directive.rule.mjs:12-49`, `eslint-local-rules/inline-directive.detect.mjs:12-31`, `eslint-local-rules/inline-directive.constant.mjs:16-52`, `eslint-local-rules/rule-sets.constant.mjs:522`, `scripts/verify-no-force.detect.mjs:270-289`

#### Scenario: an ESLint directive

- **GIVEN** a helper of the fixture app with `// eslint-disable-next-line func-style` above a
  `function` declaration
- **WHEN** ESLint lints it
- **THEN** `local/no-inline-directive` reports the comment at error, and `func-style` still
  reports the declaration
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "an inline directive is refused and silences nothing"
- **Test:** `eslint-local-rules/no-inline-directive.cases.mjs` › "an ESLint directive of any kind is refused"

#### Scenario: a TypeScript or coverage directive

- **GIVEN** a file with `// @ts-expect-error`, one with `/* c8 ignore next */` and one with
  `// prettier-ignore`
- **WHEN** the rule runs on each
- **THEN** it reports each comment, naming the directive and the fix
- **Test:** `eslint-local-rules/no-inline-directive.cases.mjs` › "a TypeScript, formatter or coverage directive is refused"

#### Scenario: a directive on the last line of a block comment

- **GIVEN** a block comment whose first line is prose and whose last line starts with
  `@ts-ignore`, and one that names it in a middle line
- **WHEN** the rule and the sweep read them
- **THEN** both report the first, as TypeScript obeys it, and neither reports the second
- **Test:** `eslint-local-rules/no-inline-directive.cases.mjs` › "a directive on the last line of a block comment is refused, as TypeScript obeys it"
- **Test:** `scripts/verify-no-force.test.mjs` › "a directive on the last line of a block comment is refused"

#### Scenario: prose that names a directive

- **GIVEN** a comment that reads "the gate refuses an eslint-disable comment"
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/no-inline-directive.cases.mjs` › "a comment that only names a directive passes"

### Requirement: LINT-03 — No JSX spread, `ui/` included

The ESLint config SHALL set `local/no-jsx-spread` at `error` for every file the React rules reach,
`src/components/ui/**` included, with no override that switches it off. A block names every prop
it hands on.

The rule SHALL be `react/jsx-props-no-spreading` in all but its message: it runs the plugin's own
detection, with the plugin's options, and says what to write instead (LINT-12).

**Evidence:** `eslint-local-rules/no-jsx-spread.rule.mjs:14-30`, `eslint-local-rules/rule-sets.constant.mjs:207`

#### Scenario: a ui block that spreads

- **GIVEN** a block under the fixture app's `src/components/ui/` that renders `<View {...rest} />`
- **WHEN** ESLint lints it
- **THEN** `local/no-jsx-spread` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a ui block that spreads its props is refused"

#### Scenario: the plugin's rule and this one

- **GIVEN** samples that spread into an HTML tag, a component and a member component, that spread
  in another place, and that set an option of the plugin
- **WHEN** both rules lint them
- **THEN** they report the same nodes under the same message id, and only the text differs
- **Test:** `eslint-local-rules/no-jsx-spread.cases.mjs` › "reports what the plugin's rule reports: ${name}"

### Requirement: LINT-04 — No `let`, no `var`

The rule `local/no-let` SHALL report every `let` declaration, in production and test files alike.
Its message SHALL name the fix:
- a `const` bound to an expression: a ternary, a `reduce`, or a helper;
- a `const` holder (`{ current }`) or a closure for state that changes (the owner's decision 6).

It SHALL fix a `let` whose bindings are never reassigned into a `const`, and only that one. `no-var`
SHALL be in the base rules for every file the unit reaches.

**Evidence:** `eslint-local-rules/no-let.rule.mjs:27-58`, `eslint-local-rules/rule-sets.constant.mjs:526`, `eslint-local-rules/rule-sets.constant.mjs:531`

#### Scenario: a let

- **GIVEN** a `let` that is reassigned in a branch, and a `let` that never is
- **WHEN** the rule runs with fixes applied
- **THEN** it reports both, and the fix rewrites only the second to `const`
- **Test:** `eslint-local-rules/no-let.cases.mjs` › "a let is refused, and one never reassigned is fixed to const"

#### Scenario: a var

- **GIVEN** a script under `scripts/` that declares a `var`
- **WHEN** the root tooling is linted
- **THEN** `no-var` reports it at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "the root tooling is judged by the hardening rules"

### Requirement: LINT-05 — No loop statement

The rule `local/no-loop` SHALL report every loop statement, in production and test files alike:
`for`, `for...in`, `for...of`, `for await...of`, `while` and `do...while`. Its message SHALL name
the fix:
- an array method: `map`, `filter`, `reduce`, `flatMap` or `Array.from`;
- an early exit through `find`, `some` or `every` (the owner's decision 5);
- `reduce` for a walk that must visit every element, such as a constant-time comparison;
- for a sequential `await`, what the place allows: in app and package code a `reduce` whose every
  step awaits the one before it, which needs no import; in a test, a Vitest config or the root
  tooling, the only seam of `@app/tooling`, its sequential runner (TOOLING-23).

It is the one rule over loops; no `no-restricted-syntax` selector repeats it.

**Evidence:** `eslint-local-rules/no-loop.rule.mjs:33-67`, `eslint-local-rules/no-loop.constant.mjs:6-27`, `eslint-local-rules/no-loop.constant.mjs:38-39`, `eslint-local-rules/rule-sets.constant.mjs:527`

#### Scenario: every loop shape

- **GIVEN** one file per loop shape
- **WHEN** the rule runs
- **THEN** it reports each loop, naming the shape and its replacement
- **Test:** `eslint-local-rules/no-loop.cases.mjs` › "a ${LOOP_FIXES[type].shape} is refused"
- **Test:** `eslint-local-rules/no-loop.cases.mjs` › "a loop that awaits in sequence names the sequential runner"

#### Scenario: the replacements

- **GIVEN** a `reduce`, a `find` with an early exit, `Array.from({ length })` and a call of the
  sequential runner
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/no-loop.cases.mjs` › "an array method or the sequential runner passes"
- **Test:** `eslint-local-rules/no-loop.cases.mjs` › "awaits chained through a reduce pass, with no import"

#### Scenario: the replacement an app can write

- **GIVEN** two helpers of the fixture app that await in sequence, one through a `reduce` and one
  through the tooling package's runner
- **WHEN** ESLint lints both with the whole config
- **THEN** no rule reports the first, and `local/dependency-seam` refuses the second
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "an app awaits in sequence with a reduce, not with the tooling runner"

### Requirement: LINT-06 — A module constant lives in a constant file

The rule `local/constant-placement` SHALL report a module-scope `const` that the constant
classifier calls a constant when it is declared in a production file that is not a constant file.
Constant files are `*.constant.ts`, `*.constant.mjs` and `*.style.ts` (the owner's decision 2). Its
message SHALL name the file to move it to: `<name>.constant.ts`, or `<name>.constant.mjs` for a
script, beside its owner (decision 7).

The classifier SHALL follow the owner's decision 1 and option C:
- **A constant:** a data literal, a literal that holds a call, an alias of a constant, an
  expression of constants only, a path built only from constants and `import.meta.url`, a
  `JSON.stringify` or an `Object.freeze` of constants, and a `new Set` or `new Map` whose every argument is a constant
  (the owner, 2026-12-05 09:01); and a value read from a JSON import, which is data read at build
  time (the owner, 2026-12-13 11:29, Q6).
- **State, not a constant:** a binding the module writes into after binding it (`x.push(…)`,
  `x.y = …`, `Object.assign(x, …)`), a `{ current }` holder among them (the owner's decision 6).
- **Not a constant:** a call result, a property of a call result, a function, and an object
  or array that holds a function anywhere, which is behaviour (an object made only of
  functions, a service, among them; an ESLint rule object, whose `create` is a function, too).
- **An import, by its name**, since its module is not read: an `ALL_CAPS` one, an enum, and
  anything from a constant file or a JSON module is a constant; a camelCase or PascalCase one is
  behaviour (LINT-07), so an object of imported functions is too. A name in neither case, such as
  the font asset `Inter_400Regular`, says nothing, and leaves its object a constant.

Test files keep their fixtures (decision 3): this rule does not judge a test or a `*.cases.mjs`
file. A framework constant passes by name, only where its route file exports it and its framework
reads it there (decision 9):
- in a Next `page`, `layout` or `default` under `src/app/`: the route segment config, `metadata`,
  `viewport` and the generators (`generateMetadata`, `generateStaticParams`, `generateViewport`);
  in a `not-found`, the metadata and the viewport;
- in a Next `route`: the HTTP methods (`GET`, `POST` and the others), the segment config and
  `generateStaticParams`; in a metadata file (`sitemap`, `icon` and the others), the segment config;
- in a Next middleware or proxy: `middleware`, `proxy` and their `config`;
- in an Expo Router `_layout`: `unstable_settings`; in one of its `+api` routes, the HTTP methods.

The rule replaces the constant half of `local/suffix-contract`.

**Evidence:** `eslint-local-rules/constant-placement.rule.mjs:57-87`, `eslint-local-rules/constant-classifier.detect.mjs:80-91`, `eslint-local-rules/constant-classifier.detect.mjs:169-194`, `eslint-local-rules/constant-classifier.detect.mjs:235-292`, `eslint-local-rules/constant-rules.constant.mjs:8-13`, `eslint-local-rules/constant-rules.constant.mjs:50-79`, `eslint-local-rules/constant-rules.detect.mjs:21-54`

#### Scenario: a constant outside a constant file

- **GIVEN** a helper that declares `const RETRY_LIMIT = 3` at module scope
- **WHEN** the rule runs
- **THEN** it reports it, naming the helper's `.constant.ts` beside it
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a module constant outside a constant file is refused"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "each constant of one declaration is refused, a leading underscore included"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a constant inside a function is local to it"

#### Scenario: option C

- **GIVEN** at module scope of a helper: `createClient()`, `{ retry: backoff() }`,
  `getConfig().name`, an object made only of arrow functions, `new Set(['a', 'b'])` and
  `new Set(readNames())`
- **WHEN** the rule runs
- **THEN** it reports only the object literal that holds a call and the `Set` of literals
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "the constant classifier follows option C"

#### Scenario: behaviour and state

- **GIVEN** a script with an object that holds a function beside its data, and one with an array
  literal it pushes into
- **WHEN** the rule runs on each
- **THEN** it reports neither: the first is behaviour, the second state
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "an object that holds a function is behaviour, not a constant"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a literal the module writes into is state, not a constant"

#### Scenario: an object of imports

- **GIVEN** `{ a: { collect: collectA } }` and `[Home]`, whose names are imported, and an object
  whose imported names are `ALL_CAPS`
- **WHEN** the rule runs on each
- **THEN** it reports only the last
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported functions is behaviour, read from their names"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported constants is a constant"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "an object of imported functions is named in camelCase"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "an import whose name is neither case says nothing, and its object stays a constant"

#### Scenario: a path constant of a script

- **GIVEN** a script under `scripts/` with `const ROOT = fileURLToPath(new URL('..', import.meta.url))`
- **WHEN** the root tooling is linted
- **THEN** the rule reports it, naming the script's `.constant.mjs`
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a path constant of a script moves to its constant file"

#### Scenario: framework constants

- **GIVEN** a route entry under `src/app/` that exports `revalidate` and `metadata`; a helper that
  exports the same two names; a route entry that declares `runtime` and does not export it, or
  exports a middleware's `config`; and a file under `src/app/` that is no route file
- **WHEN** the rule runs on each
- **THEN** the first passes and the others are reported
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "framework constants pass by name in their route files"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a framework name passes in the file its framework reads: ${why}"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "framework names outside a route file are refused"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a framework name passes nowhere else: ${why}"

#### Scenario: a test keeps its fixtures

- **GIVEN** a test file that declares a fixture object at module scope
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a test keeps its fixtures"

### Requirement: LINT-07 — A fixed value is ALL_CAPS, a value made at run time is camelCase

The rule `local/constant-case` SHALL read every module-scope `const` of every file through the
classifier of LINT-06:
- a binding the classifier calls a constant is named in `ALL_CAPS` (`SCREAMING_SNAKE_CASE`);
- any other value binding is named in camelCase, or PascalCase for a component.

The framework names of LINT-06 keep the name their framework dictates. A `declare const` holds no
value, only a type, so the rule SHALL skip it (the owner, 2026-12-13 11:29, Q6). Its message SHALL
name the case to use. It SHALL fix a binding no other module imports, renaming its references in the file,
and only offer a suggestion for an exported one.

**Evidence:** `eslint-local-rules/constant-case.rule.mjs:63-129`, `eslint-local-rules/constant-classifier.detect.mjs:252-292`, `eslint-local-rules/constant-rules.detect.mjs:38-46`, `eslint-local-rules/rule-sets.constant.mjs:523`

#### Scenario: the two cases

- **GIVEN** `const defaultTheme = { mode: 'light' }`, `const keys = new Set(['a'])` and
  `const QUERY_CLIENT = createQueryClient()`
- **WHEN** the rule runs with fixes applied
- **THEN** it reports all three, renames the first to `DEFAULT_THEME` and the second to `KEYS`
  with their references, and asks for camelCase on the third
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a fixed value is ALL_CAPS and a value made at run time camelCase"

#### Scenario: a framework constant

- **GIVEN** a route entry that exports `metadata` and `viewport`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a framework constant keeps the name its framework dictates"

#### Scenario: a value read from JSON, and a declaration with no value

- **GIVEN** `export const APP_NAME = en.app.name` where `en` is the default import of a `.json`
  module, and `declare const BACKEND_CLIENT_BRAND: unique symbol`
- **WHEN** the rule runs
- **THEN** it reports neither
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a value read from a JSON import is fixed"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a declare const holds no value and is skipped"

### Requirement: LINT-08 — Every type lives in a type file

The rule `local/type-placement` SHALL report every `interface`, `type` alias and `enum` declared
in a TypeScript file other than a `*.type.ts` or a declaration file (`.d.ts`, `.d.mts`). It reads
every file: views, hooks, constants, schemas, helpers, stores, adapters and tests.

A type derived from a constant or a schema moves too: its type file reaches the value with
`import type`.

Its message SHALL name the `.type.ts` of the file's block or name. The rule replaces
`local/suffix-contract`, which is removed: its type half is this rule, and its constant half is
LINT-06.

**Evidence:** `eslint-local-rules/type-placement.rule.mjs:22-53`, `eslint-local-rules/type-placement.detect.mjs:10-14`, `eslint-local-rules/rule-sets.constant.mjs:530`

#### Scenario: a type outside a type file

- **GIVEN** an interface in a component, a type alias in a store and an enum in a constant file
- **WHEN** the rule runs on each
- **THEN** it reports all three, naming the type file to move each to
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a type outside a type file is refused, a view included"
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a type in a store is refused"
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "an enum in a constant file is refused"

#### Scenario: a derived type

- **GIVEN** a type file declaring `type StatusType = (typeof STATUS)[keyof typeof STATUS]` with
  `import type { STATUS }` from its constant file, and the same alias declared in the constant
  file
- **WHEN** the rule runs on each
- **THEN** the type file passes and the constant file is reported
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a type derived from a constant lives in the type file"
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a type derived from a constant outside the type file is refused"

#### Scenario: a declaration file

- **GIVEN** a `.d.ts` that declares a module augmentation
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a declaration file holds types"

### Requirement: LINT-09 — Every function of ours takes one object

The rule `local/single-object-params` SHALL report at `error`, in every file the unit reaches,
tests and `.mjs` included, a function whose parameter list is anything but empty or one
destructured object, a single positional parameter included.

A positional parameter SHALL pass only where its signature is dictated by its caller:
- **by callee:** a callback handed to an array, iterator, promise or `Array.from` method; to
  `replace` or `replaceAll`; to `sort` or `toSorted`; to a test function, the body of a
  `test.each` or `describe.each` row included; to an event emitter's `on`, `once`, `off` or
  `addEventListener`; to a stream's `write`; to a timer; or to `new Promise`;
- **by JSX attribute:** a function that is the value of a JSX attribute;
- **by a package's type or call:** a function typed by a package's type (a TypeScript annotation,
  or a JSDoc `@type {import('<package>')…}`), handed to a call rooted at a package import or at a
  binding annotated with a package's type (`const client: SupabaseClient = …` makes
  `client.auth.onAuthStateChange(cb)` the package's call; the owner, 2026-12-13 11:29, Q6), as an
  argument or a value nested in an object or array argument, or returned by such a function,
  such as an ESLint rule's visitors. The place is local/dependency-seam's: it refuses a package
  import outside the package's seam in `.agents/contracts/dependencies.json`, so a package import
  this rule reads is in its seam (Certifipago #960, by place and type). The root tooling holds no
  seam in that contract, so there the package's type or call decides alone;
- **by use:** a function bound to a name whose every use is one of those places;
- **by the language or the framework:** a type predicate (`value is T`), which names its
  parameter; a setter, which takes the value assigned to it; an export a framework reads by name
  from its route file, where LINT-06 says it reads it (a Next route handler such as `POST`,
  `middleware`, `generateMetadata`), under its own name or renamed as it is exported; a method of a
  class that extends a package's class or stands where its caller dictates it (a class a `vi.mock`
  factory returns);
- **by stand-in:** every function of a vendor stand-in, a module under an app's `src/test/mocks/`
  or a `__mocks__` folder that the test runner loads in place of a package, whose signatures and
  export names are the vendor's (the owner's option B: vendor mocks). `local/constant-case`
  leaves its export names as the vendor spells them.

A workspace package of ours (`@app/*`) dictates nothing, imported or named by a JSDoc type. It SHALL keep no list of names:
`THIRD_PARTY_CALLBACK_NAMES` and `EVENT_PARAM_RE` go. Its message SHALL name the fix:
`({ a, b }) =>` at the declaration, and `{ a, b }` at each call.

**Evidence:** `eslint-local-rules/single-object-params.rule.mjs:20-52`, `eslint-local-rules/single-object-params.detect.mjs:39-40`, `eslint-local-rules/single-object-params.detect.mjs:76-132`, `eslint-local-rules/single-object-params.detect.mjs:142-236`, `eslint-local-rules/single-object-params.detect.mjs:251-256`, `eslint-local-rules/single-object-params.constant.mjs:8-65`, `eslint-local-rules/single-object-params.constant.mjs:89`, `eslint-local-rules/constant-rules.detect.mjs:38-46`, `eslint-local-rules/rule-sets.constant.mjs:528`

#### Scenario: positional parameters

- **GIVEN** `const total = (a: number, b: number) => a + b` and `const double = (value: number) => value * 2`
- **WHEN** the rule runs
- **THEN** it reports both
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a positional parameter is refused, one alone included"

#### Scenario: a callback handed to a call of ours

- **GIVEN** `build({ toRow: (item) => item })`, and a function both passed to `map` and called
  directly
- **WHEN** the rule runs
- **THEN** it reports both
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call of ours is refused"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call of a workspace package is refused"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a JSDoc type of our own, relative or of a workspace package, dictates nothing"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a name called directly anywhere takes one object"

#### Scenario: a shape its callee dictates

- **GIVEN** `items.map((item, index) => …)`, `text.replace(PATTERN, (match) => …)`,
  `rows.toSorted((left, right) => …)`, `test.each(ROWS)('%s', (name, value) => …)`,
  `emitter.on('data', (chunk) => …)` and `new Promise((resolve, reject) => …)`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a callback whose shape its callee dictates passes"

#### Scenario: a JSX handler

- **GIVEN** `onChangeText={(text) => setQuery({ text })}` on an element
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a function that is a JSX attribute value passes"

#### Scenario: a package's type or call

- **GIVEN** a cookie adapter typed by `CookieMethodsServer` of `@supabase/ssr`, a `setAll` handed
  to its `createServerClient`, an ESLint rule typed by a JSDoc `RuleModule`, and a function used
  only as a `map` callback
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a function typed by or handed to a package export passes"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a rule module typed by its package type passes"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a name used only where its caller dictates passes"

#### Scenario: a call on a binding typed by a package

- **GIVEN** `const client: SupabaseClient = fromBackendClient(…)`, a local adapter's result, and
  `client.auth.onAuthStateChange((event, session) => …)`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a callback handed to a call on a package-typed binding passes"

#### Scenario: a signature the language, a framework or a vendor dictates

- **GIVEN** a type predicate, a setter, a `POST` a route file exports, a class a `vi.mock` factory
  returns and a vendor stand-in under the src/test/mocks/ folder of an app
- **WHEN** the rule runs on each
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a type predicate keeps the parameter it names"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a setter keeps the one parameter the language gives it"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a route export its framework reads by name passes"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a middleware keeps the signature its framework calls"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "an Expo Router API route keeps the signature its framework calls"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a class a mock factory returns keeps its vendor constructor"
- **Test:** `eslint-local-rules/single-object-params.cases.mjs` › "a vendor stand-in keeps its vendor\'s signatures"

### Requirement: LINT-10 — A `test.each` title names its row

The rule `local/test-each-title` SHALL report the title of a table of tests with neither a printf
placeholder (`%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%#`, `%$`) nor a `$name`; `%%` is no placeholder.
The table is the argument or the tagged template of `each` or `for`, on `test`, `it`, `describe` or
`suite`, at any depth of a chain (`test.concurrent.only.each`, `test.skipIf(…).each`). The title is
a literal, a template or a concatenation, read through the constants of its own file; one with a
part whose text is elsewhere, a call or an import, is not judged. Its message SHALL name both shapes
the owner allowed:
- `'%s'`, with the name as the row's first element;
- a descriptive title with a placeholder.

**Evidence:** `eslint-local-rules/test-each-title.rule.mjs:28-125`, `eslint-local-rules/test-each-title.constant.mjs:5-12`, `eslint-local-rules/rule-sets.constant.mjs:529`

#### Scenario: a title with no placeholder

- **GIVEN** `test.each(ROWS)('parses the row', …)`
- **WHEN** the rule runs
- **THEN** it reports the title
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a test.each title with no placeholder is refused"

#### Scenario: every shape of a table and of a title

- **GIVEN** a tagged-template table, `test.for(ROWS)`, `test.concurrent.only.each(ROWS)`, and titles
  with no placeholder held in a constant, built with `+` or written with `%%`
- **WHEN** the rule runs
- **THEN** it reports each title
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "the table method is read in every shape: ${shape}"
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "the title is read however it is written: ${shape}"

#### Scenario: the allowed titles

- **GIVEN** `'%s'`, `'parses %s as %d'`, `'parses $name'`, `'case %$'` and an imported title
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a title with a placeholder, a $name or no literal passes"
- **Test:** `eslint-local-rules/type-and-title.cases.mjs` › "a row number, a placeholder in a constant and a title no one can read here pass"

### Requirement: LINT-11 — No tracked file forces or skips a check

`pnpm verify:no-force` SHALL read every file `git ls-files` lists and exit 1 naming each `path:line`
that does what the LAW "A check is never forced or skipped" forbids. It reads:
- **Commands:** shell scripts, git hooks, the `run` steps of CI workflows, the `scripts` of
  every `package.json`, PowerShell scripts, the commands an agent runs from the SDD config
  `openspec/config.yaml` (every key named `command` or ending in `_command`), and the fenced blocks
  of the Markdown files tagged as a shell. Each is read with the no-force hook's own readers, `bashForce` and
  `powershellForce` of `scripts/agent-harness/no-force/command.mjs`, so the hook and the sweep
  share one definition.
- **Workflows:** `continue-on-error`.
- **Shell:** an `|| true` that swallows a failure.
- **Code:** in JavaScript and TypeScript, a `force: true` property of an object handed to a
  call, a forcing option or `HUSKY: '0'` in an argument list or environment handed to a process
  call, and a skipped or `todo` test. A test is skipped by its name (`xit`), by `skip`, `todo`,
  `fixme`, `skipIf` or `runIf` anywhere in the chain it is called through
  (`test.skip.each(rows)`), or by its options.
- **Directives:** the inline directives of LINT-02, in the files ESLint does not lint.

**A value is read wherever it is kept.** In code, the sweep SHALL follow a name to the constant it
stands for before it reads a call: one of the file, found in the nearest scope that declares it,
one another file of the repository exports, through an alias, a package's `exports` or a
re-export, or a member of an object of either, `Object.freeze` and `as const` included. It reads
what a spread adds to a list or an object, and both sides of a condition. The finding SHALL stay at
the call, so a registered exception passes at the file that runs it, wherever its constant is kept.
A part it cannot follow to its text, such as a parameter or what a function returns, is read as a
plain word, in a template or a concatenation too, and the gate's `notCovered` names those parts.

**Every tracked file is classified.** Each SHALL be of a kind a reader takes, or of a kind that
`NOT_READ` of `scripts/verify-no-force.constant.mjs` lists with the reason it holds no command the
sweep owes a look: an image, a font, a licence, an empty `.gitkeep`, a list of ignored paths, a
generated projection whose source the sweep reads. A file of neither kind SHALL be a finding that
names its path and says how to classify it: for a language that can hold a command, a reader with
its test added to the sweep's readers; for a kind that can hold none, an entry with its reason. A
later language needs that one entry and nothing else. Each kind is the narrowest pattern that is
true: a file with no extension is listed by its name, and no kind matches every file. YAML and
TOML other than the files a reader takes can hold a command (a compose file, another CI's
pipeline, a task runner's config), so neither is listed by its extension: each such file is
listed by its path, and a new one fails until it is classified. SQL is listed by its extension,
since it starts no program unless a statement asks it to. The gate's `notCovered` names what a
listed kind may still hold, a `HUSKY=0` in an `.env.example` among them. A kind with no file in
the tree fails nothing, so a project that prunes a capability still passes.

It SHALL fail closed: a command it cannot read is a finding naming its fence or line, a JSON file
that does not parse is one naming the line it breaks at (comments and trailing commas parse, as
TypeScript reads a config), and a run with nothing to read exits 1 and says why: a git that fails
or lists no file, and a `--path` that names no file or a file of a kind listed as not read, with
that kind's reason. A `--path` on a file of no kind gives the gate's own finding. It lists its own
repository whatever `GIT_DIR` a git hook hands it. With `--path <file>` it reads that one file, the
one-file check of LINT-12. A path inside the repository is classified as the path it has there,
whatever its slashes or drive-letter case, so the absolute path an agent's tools hand it gets the
same answer as the tree's own run. It lives under `scripts/` and imports the hook's readers: the hook's folder is a
locked rule path, and the sweep adds nothing there.

The registered exceptions of `AGENTS.md` pass, each only in the file whose call it is:
- `taskkill /T /F` and `taskkill /F /PID` under `scripts/agent-harness/reaper/` and in
  `packages/tooling/src/process-tree.mjs`.

<!-- region diagrams -->

- the archify preview's `force: true` in `.claude/skills/archify/bin/preview.mjs`.

<!-- endregion diagrams -->

The sweep reads them from its constant file, `scripts/verify-no-force.constant.mjs`, which a test
holds equal to the LAW's text. That file and the detector carry the gate's name, so the write
guard asks before either is edited.

**Evidence:** `scripts/verify-no-force.mjs:50-156`, `scripts/verify-no-force.detect.mjs:44-69`, `scripts/verify-no-force.detect.mjs:96-150`, `scripts/verify-no-force.detect.mjs:189-207`, `scripts/verify-no-force.detect.mjs:218-316`, `scripts/verify-no-force.detect.mjs:319-364`, `scripts/verify-no-force.calls.mjs:46-268`, `scripts/app-source.mjs:67-102`, `scripts/app-source.mjs:145-330`, `scripts/verify-no-force.constant.mjs:106-217`, `package.json:99-100`, `.agents/contracts/gates.json:304`, `.agents/contracts/gates.json:311`

#### Scenario: a CI step, a package script and a shell script

- **GIVEN** a workflow step with `continue-on-error: true`, a `package.json` script running
  `git push --force`, and a shell script ending a command with `|| true`
- **WHEN** the sweep runs
- **THEN** it names all three and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a workflow, a package script and a shell script are read"

#### Scenario: a doc fence

- **GIVEN** a Markdown file with a `bash` fence that runs `git commit --no-verify`, and a fence
  whose command holds a `<file>` redirection placeholder
- **WHEN** the sweep runs
- **THEN** it names the first as a skip and the second as unreadable, and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a doc fence is read like a command, and one it cannot read fails closed"

#### Scenario: code

- **GIVEN** `rmSync(path, { recursive: true, force: true })`, a `spawn` of git with `['push', '--force']`,
  and a `test.skip`
- **WHEN** the sweep runs
- **THEN** it names all three
- **Test:** `scripts/verify-no-force.test.mjs` › "a force or skip in code is refused"

#### Scenario: every spelling

- **GIVEN** a force in a template, in a concatenation and in an argument built from either; a test
  skipped through `test.skip.each`, `test.skipIf`, `describe.runIf` or a tagged table; and a test
  whose options skip it
- **WHEN** the sweep runs on each
- **THEN** it names each one
- **Test:** `scripts/verify-no-force.test.mjs` › "a command is read however it is written: ${why}"
- **Test:** `scripts/verify-no-force.test.mjs` › "a skipped test is refused however it is spelled: ${spelling}"
- **Test:** `scripts/verify-no-force.test.mjs` › "a test switched off by its options is refused: ${why}"

#### Scenario: a force kept in a constant

- **GIVEN** a process call, a call that takes options and a test, each with its force or skip kept
  in a constant: of the file, of another file, imported whole, through the package alias, under
  another name from a package; a whole list, a list spread into it, a member of an object, frozen
  or not; the program with its option, a shell string, a part of a template; one side of a
  condition; a name two functions declare; and an options object, one spread into it, or an
  environment
- **WHEN** the sweep runs on each
- **THEN** it names each one, at the call
- **Test:** `scripts/verify-no-force.test.mjs` › "a force kept in a constant is refused: ${why}"

#### Scenario: a constant that forces nothing

- **GIVEN** a constant with no force in a process call, a force no command takes, and a parameter
  that has the name of a constant with one; and constants that name each other, beside a force
- **WHEN** the sweep runs on each
- **THEN** the first file passes, and the second ends its search and names the one force
- **Test:** `scripts/verify-no-force.test.mjs` › "a constant with no force, one no command takes and a parameter of the same name pass"
- **Test:** `scripts/verify-no-force.test.mjs` › "constants that name each other end the search, and the rest of the file is read"

#### Scenario: a JSON file

- **GIVEN** a `package.json` that does not parse, and a config whose comments and trailing commas
  surround a `git push --force`
- **WHEN** the sweep runs on each
- **THEN** it names the first as unparsed and the force in the second
- **Test:** `scripts/verify-no-force.test.mjs` › "a JSON file that does not parse fails closed"
- **Test:** `scripts/verify-no-force.test.mjs` › "a JSON config with comments is read"

#### Scenario: the registered exceptions

- **GIVEN** `taskkill /T /F` in `scripts/agent-harness/reaper/platform.mjs`, and the same command
  in another script
- **WHEN** the sweep runs
- **THEN** it names only the second, and its exception list equals the registered exceptions of
  `AGENTS.md`
- **Test:** `scripts/verify-no-force.test.mjs` › "the registered exceptions pass only where AGENTS.md registers them"
- **Test:** `scripts/verify-no-force.test.mjs` › "a registered exception passes at its call, wherever its constant is kept"

#### Scenario: where a finding is

- **GIVEN** a shell script, a git hook, a PowerShell script, a doc fence, a workflow, a JavaScript
  file and a `package.json`, each with a force or a skip past its first line
- **WHEN** the sweep reads each
- **THEN** the finding names the file and the line the force or the skip is on
- **Test:** `scripts/verify-no-force.test.mjs` › "a finding names its file and the line the force is on"

#### Scenario: the SDD config

- **GIVEN** an SDD config whose `test_command` skips a hook, whose linter's `command` forces a push
  and whose notes and tools name a force in prose, then one whose command does not parse
- **WHEN** the sweep reads each
- **THEN** it names the two commands at their lines and nothing in the prose, and refuses the one
  it cannot read
- **Test:** `scripts/verify-no-force.test.mjs` › "the SDD config is read: every command an agent runs from it"

#### Scenario: a file of a kind nobody classified

- **GIVEN** a Python script and a file with no extension, of no kind a reader takes or the list
  names
- **WHEN** the sweep runs, over the tree and with `--path`
- **THEN** it names each and says how to classify it, with the same message both ways, and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a Python script"
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a file with no extension"
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified is named, with how to classify it"
- **Test:** `scripts/verify-no-force.test.mjs` › "--path on a file of a kind nobody classified gives the gate's own message"
- **Test:** `scripts/verify-no-force.test.mjs` › "an absolute path inside the repository is classified as the path it has there"

#### Scenario: the kinds

- **GIVEN** every tracked file of this repository, paths that no kind should take, and a tree that
  holds only some of the kinds listed as not read
- **WHEN** each is classified
- **THEN** every tracked file has a kind, no kind takes the other paths, every listed kind has its
  reason, and the tree with kinds missing passes
- **Test:** `scripts/verify-no-force.test.mjs` › "every tracked file of this repository is read or listed as not read"
- **Test:** `scripts/verify-no-force.test.mjs` › "no kind of the sweep takes every file"
- **Test:** `scripts/verify-no-force.test.mjs` › "a kind listed as not read passes, with or without a file of it in the tree"

#### Scenario: nothing to read

- **GIVEN** a git that fails, a git that lists no file, `--path` with a file of a kind listed as not
  read, and `--path` with no file
- **WHEN** the sweep runs on each
- **THEN** it exits 1, says why, and prints no pass
- **Test:** `scripts/verify-no-force.test.mjs` › "a git that fails is no clean sweep"
- **Test:** `scripts/verify-no-force.test.mjs` › "a git that lists no file is no clean sweep"
- **Test:** `scripts/verify-no-force.test.mjs` › "--path with a file no reader takes, or with none, is no clean sweep"

#### Scenario: this repository

- **GIVEN** this repository's tracked files
- **WHEN** the sweep runs
- **THEN** it reports nothing and exits 0
- **Test:** `scripts/verify-no-force.test.mjs` › "the sweep finds nothing in this repository"
- **Test:** `scripts/verify-no-force.test.mjs` › "the sweep of a git hook reads this repository, not the one GIT_DIR names"

### Requirement: LINT-12 — Every rule of this unit tells an agent how to comply

The owner, 2026-12-05 07:57 (translated from Spanish): "everything we do should not stay only as
rules, but also how the agents can apply it, and not keep bouncing off the linter". Every rule of
this unit SHALL ship four things.

**A message naming the fix and where it goes.** Every message SHALL say what to write instead.
When the fix moves code to another file, it SHALL also name that file's path pattern:
`<name>.constant.ts` or `<name>.constant.mjs` beside the file, or the block's `<Name>.type.ts`.

**An autofix or suggestion.** A rule SHALL fix where the rewrite is mechanical and keeps behaviour,
as LINT-04 and LINT-07 state, and every fix SHALL leave code the rule no longer reports.

**A recipe.** Every rule SHALL carry a `meta.docs.url` pointing at its section of
`docs/code-standards.md`. That section SHALL hold a wrong and a right fenced example for each kind
of finding. The `arch` skill SHALL point to every such section.

**A one-file check.** `docs/code-standards.md` SHALL document how an agent checks one touched file
before the full gate: `pnpm exec eslint <path>` from the repository root, and
`pnpm verify:no-force --path <path>` for the sweep (LINT-11).

**Evidence:** `eslint-local-rules/hardening.cases.mjs:93-166`, `docs/code-standards.md:1130-1131`, `.claude/skills/arch/SKILL.md:298-304`

#### Scenario: a message names the fix and where it goes

- **GIVEN** every message of every rule this spec states
- **WHEN** the test reads them
- **THEN** each names the code to write, and the messages of LINT-06 and LINT-08 name the path
  pattern of the file the fix goes to
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "every hardening message names the fix and where it goes"

#### Scenario: a fix leaves nothing to report

- **GIVEN** every invalid case of a rule of this unit that declares a fix
- **WHEN** the fix is applied and the rule runs again on the output
- **THEN** the output parses and the rule reports nothing on the code it fixed
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "every hardening fix leaves code its rule no longer reports"

#### Scenario: the recipes

- **GIVEN** every rule this spec states, `docs/code-standards.md` and the `arch` skill
- **WHEN** the test reads each rule's URL, the section it names and the skill
- **THEN** every section holds a wrong and a right fence, and the skill links every section
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "every hardening rule has its recipe, and the arch skill points to it"

#### Scenario: the one-file check

- **GIVEN** `docs/code-standards.md`, a planted file with a `let`, and the sweep run with `--path`
  on a script holding `git push --force`
- **WHEN** the test reads the doc and runs the sweep on that one file
- **THEN** the doc names both commands, and the sweep reports that one file only
- **Test:** `scripts/verify-no-force.test.mjs` › "one file is checked with --path, and the doc names the one-file checks"

### Requirement: LINT-13 — The scaffolding skills emit code this unit passes

The `component`, `screen`, `service`, `feature`, `store`, `lib`, `mock`, `modify` and `test` skills
SHALL hold only TypeScript fences that parse and pass every rule of this unit, so an agent's first
write from them draws no finding (the owner's answer to Q3, 2026-12-05 09:01; `mock` writes code as
the other eight do, so it is held too).

Each such fence SHALL name, in its first line, the file it belongs to: a comment holding its path
with the skill's placeholders. The golden test SHALL fill the placeholders with a sample name, lint
each fence as that file of the fixture app and fail on any finding of this unit's rules. A
fragment that is no whole file is fenced as `text`, never as TypeScript.

**Evidence:** `eslint-local-rules/scaffolds.constant.mjs:8-18`, `eslint-local-rules/scaffolds.cases.mjs:106-241`

#### Scenario: the nine skills

- **GIVEN** the nine scaffolding skills of this repository
- **WHEN** the golden test fills and lints every TypeScript fence
- **THEN** every fence parses and has no finding of this unit's rules
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "every scaffolding skill fence passes the hardening rules"

#### Scenario: a fence that breaks a rule

- **GIVEN** a planted skill whose component fence declares an interface and a `let`
- **WHEN** the golden test runs on it
- **THEN** it names the skill, the fence and both findings, and fails
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that breaks a hardening rule fails the golden test"

#### Scenario: a fence with no file

- **GIVEN** a planted skill with a TypeScript fence whose first line names no file
- **WHEN** the golden test runs on it
- **THEN** it names the fence as one it cannot place, and fails
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that names no file fails closed"

## Open questions

None.
