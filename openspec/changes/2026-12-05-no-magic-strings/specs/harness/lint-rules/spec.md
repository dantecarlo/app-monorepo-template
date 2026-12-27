# Delta: harness/lint-rules

> **Change:** `2026-12-05-no-magic-strings`

## MODIFIED Requirements

### Requirement: LINT-06 — A module constant lives in a constant file

The rule `local/constant-placement` SHALL report a module-scope `const` that the constant
classifier calls a constant when it is declared in a production file that is not a constant file.
Constant files are what `CONSTANT_FILE` names: a `*.constant.*` or `*.style.*` file of any
JavaScript or TypeScript extension, and a declaration file (the owner's decision 2). Its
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

The route segment config is the names Next's segment config schema reads
(`AppSegmentConfigSchemaKeys`), no list of exemptions: a test holds `SEGMENT_CONFIG` equal to the
schema of the installed Next, so a name Next adds or drops fails it. Next 16.2.9 reads `dynamic`,
`dynamicParams`, `fetchCache`, `maxDuration`, `preferredRegion`, `revalidate`, `runtime`,
`unstable_dynamicStaleTime` and `unstable_instant`; it removed the route-level `experimental_ppr`
for `cacheComponents`.

It SHALL leave to the literal family a constant whose value that family's classifier gives to a
raw colour or to copy (harness/literals LIT-20, rows 1 and 2): `local/style-token-values` and
`local/no-ui-literal` report it, because its fix is a token or a catalog key, never a constant
file. Its one detector, `placedConstantsOf`, is exported from the rule's module and called by the
rule, so a hand-over entry gives the family exactly the declarations the rule reports
(harness/literals LIT-29). It reads the value through `as`, `satisfies`, a type assertion, `!`
and parentheses with `heldValueOf`, the classifier's own reading, so a cast changes no owner.

The rule replaces the constant half of `local/suffix-contract`.

**Evidence:** `eslint-local-rules/constant-placement.rule.mjs:45-55`, `eslint-local-rules/constant-placement.rule.mjs:31-40`, `eslint-local-rules/constant-classifier.detect.mjs:168-169`, `eslint-local-rules/constant-classifier.detect.mjs:263-303`, `eslint-local-rules/constant-rules.constant.mjs:8-13`, `eslint-local-rules/constant-rules.constant.mjs:54-83`, `eslint-local-rules/platform-vocabulary.cases.mjs:123-125`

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

#### Scenario: the segment config is Next's schema

- **GIVEN** `SEGMENT_CONFIG` and the segment config schema of the installed Next, and a route file
  that exports `experimental_ppr`
- **WHEN** they are compared, and the rule runs on the file
- **THEN** they hold the same names, and `experimental_ppr`, which Next no longer reads, is
  reported
- **Test:** `eslint-local-rules/platform-vocabulary.cases.mjs` › "every platform vocabulary is that platform's own"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a segment config name Next no longer reads is refused in a route file"

#### Scenario: a test keeps its fixtures

- **GIVEN** a test file that declares a fixture object at module scope
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a test keeps its fixtures"

#### Scenario: a colour or copy constant

- **GIVEN** `const BRAND = '#fff'`, `const SUBMIT_LABEL = 'Save'` and `const RETRY = 3` at module scope
  of a ui component
- **WHEN** the rule runs
- **THEN** it reports `RETRY` alone: the colour is `local/style-token-values`'s and the copy
  `local/no-ui-literal`'s, as they are when each value is held by `as`, `satisfies` or parentheses
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a colour or copy constant is left to its content rule"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a colour or copy constant is left to its content rule through as, satisfies and parentheses"
