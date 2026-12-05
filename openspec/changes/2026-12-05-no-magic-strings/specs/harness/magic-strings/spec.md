# Delta: harness/magic-strings

> **Change:** `2026-12-05-no-magic-strings`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`MAGIC`, governing `eslint-local-rules/magic-string.detect.mjs` and
`scripts/report-magic-strings.mjs`, and derived from `docs/code-standards.md` §7. Its row joins
the table of `openspec/README.md` § 2.1.

Its purpose: the harness unit that keeps string literals in their constant files. It is made of
the rule `local/no-magic-string`, its detector, its cases and the report that measures a backlog.
Numbers stay with `no-magic-numbers`, and the values a style file holds stay with the styling
rules of apps/web and apps/mobile.

Every case below lints a source under the path it stands for, as the other cases files of
`eslint-local-rules/` do. A scenario whose title starts "refuses" expects one report, and the
report names the literal's kind.

## ADDED Requirements

### Requirement: MAGIC-01 — A string outside the allowed contexts fails lint

`local/no-magic-string` SHALL report, at `error`, every string literal, every template literal
whose text parts are not all empty, and every JSX text child that is not blank, in the non-test
source of an app or a package, that sits in none of the contexts MAGIC-02 to MAGIC-11 allow. The
report SHALL name the literal's kind and the owner whose `*.constant.*` it moves to.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a JSX prop value

- **GIVEN** `<Button variant="primary" />` in a component of a screen of the web app
- **WHEN** the file is linted
- **THEN** the value is reported as a JSX prop
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a literal JSX prop value"

#### Scenario: a class string outside a style file

- **GIVEN** `className="flex-none"` in a component, and `cn('px-2', x)` in a hook
- **WHEN** each file is linted
- **THEN** each class string is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a class string outside a style file"

#### Scenario: a JSX text child

- **GIVEN** `<Text>×</Text>` in a component
- **WHEN** the file is linted
- **THEN** the text is reported, and `<Text>{label}</Text>` is not
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a JSX text child that is not blank"

#### Scenario: a comparison and a switch case

- **GIVEN** `status === 'active'` and `case 'archived':` in an adapter
- **WHEN** the file is linted
- **THEN** both literals are reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a literal compared or switched on"

#### Scenario: an object value, a default and a fallback

- **GIVEN** `{ title: 'Inbox' }`, `({ tone = 'neutral' })` and `value ?? 'none'` in a component
- **WHEN** the file is linted
- **THEN** the three literals are reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a literal object value, default or fallback"

#### Scenario: the domain kinds

- **GIVEN** `router.push('/items')`, `storage.getItem('app.theme')`,
  `addEventListener('keydown', h)`, `new Error('not configured')`, `{ code: 'NOT_FOUND' }`,
  `console.warn('no consent')` and `process.env['SUPABASE_URL']` in a lib seam
- **WHEN** the file is linted
- **THEN** each is reported with its kind: route path, storage key, event name, error message,
  error code, log message, env var name
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a route path, a storage key, an event name, an error, a log message and an env var name"

#### Scenario: a template literal

- **GIVEN** `` `${base}/items` `` and `` `${a}${b}` `` in a helper
- **WHEN** the file is linted
- **THEN** the first is reported and the second, whose text parts are all empty, is not
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a template literal with text, and passes one made only of substitutions"

#### Scenario: a string const outside a constant file

- **GIVEN** `const PREFIX = 'ph_'` at the top of a `*.helper.ts`
- **WHEN** the file is linted
- **THEN** the literal is reported, and the same line in the sibling `*.constant.ts` is not
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a string const outside a constant file"

#### Scenario: a literal type outside a type file

- **GIVEN** `useState<'idle' | 'busy'>()` in a hook, and `status: 'loading' | 'ready'` in a store
- **WHEN** each file is linted
- **THEN** each literal type is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a literal type outside a type file"

#### Scenario: a runtime value in a type file

- **GIVEN** `export const ConsentStatusEnum = { GRANTED: 'granted' } as const` in a `*.type.ts`
- **WHEN** the file is linted
- **THEN** the value is reported: a type file holds literal types only (code-standards §3.1)
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a runtime value in a type file"

#### Scenario: a CSS value outside a style file

- **GIVEN** `{ width: '100%' }` in a component and `fill="none"` on an SVG element
- **WHEN** the file is linted
- **THEN** both are reported (open question Q3)
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a CSS value outside a style file"

#### Scenario: a vendor prop value

- **GIVEN** `<Modal animationType="fade" />` in a mobile `ui/` block, and `Platform.OS === 'ios'`
- **WHEN** the file is linted
- **THEN** both are reported (open question Q4)
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a vendor's own string outside its seam's constant file"

### Requirement: MAGIC-02 — Import and export specifiers pass

`local/no-magic-string` SHALL NOT report the specifier of an `import`, an `export … from`, an
`import()`, a `require()`, a `vi.mock` or `vi.importActual`, an `import('…')` type, or a
`declare module`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: every module specifier

- **GIVEN** one of each in a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes every module specifier"

### Requirement: MAGIC-03 — A literal inside a constant file passes

`local/no-magic-string` SHALL NOT report a literal in a file named `*.constant.ts`,
`*.constant.tsx`, `*.constant.mts` or `*.constant.mjs`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a constant file

- **GIVEN** `export const BUTTON_VARIANT = { PRIMARY: 'primary' } as const` in `Button.constant.ts`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a literal inside a constant file"

### Requirement: MAGIC-04 — A literal type inside a type file passes

`local/no-magic-string` SHALL NOT report a literal in a type position of a file named
`*.type.ts` or `*.type.mts`: a union, a property's type, a `Pick` or `Omit` key, a template
literal type.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a type file

- **GIVEN** `export type StatusType = 'active' | 'archived'` and `Pick<IItem, 'title'>` in a
  `*.type.ts`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a literal type inside a type file"

### Requirement: MAGIC-05 — A string inside a style file passes

`local/no-magic-string` SHALL NOT report a literal in a file named `*.style.ts` or
`*.style.tsx`. What such a string holds is judged by the styling rules.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a style file

- **GIVEN** `export const ROOT = 'flex items-center gap-2'` in a `*.style.ts`
- **WHEN** the file is linted
- **THEN** `local/no-magic-string` reports nothing
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a class string inside a style file"

### Requirement: MAGIC-06 — A typed translation key passes

`local/no-magic-string` SHALL NOT report the first argument of a call to `t` when `t` is bound by
destructuring, or reached as a member, of the value a function imported from the app's i18n seam
(`@/lib/i18n/…`) returns. The compiler holds that argument to `TranslationKeyType`, so a key the
catalog lacks does not compile. It SHALL report the same call when `t` comes from anywhere else.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the seam's translator

- **GIVEN** `const { t } = useAppTranslator()`, imported from `@/lib/i18n/useAppTranslator.hook`,
  and `t('common.cancel')`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a key given to the t of the i18n seam's translator"

#### Scenario: another function named t

- **GIVEN** `const t = (key) => key` declared in the file, and `t('common.cancel')`
- **WHEN** the file is linted
- **THEN** the key is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a key given to a t that is not the seam's translator"

### Requirement: MAGIC-07 — A test is not judged

`local/no-magic-string` SHALL NOT apply to a file named `*.test.*` or `*.spec.*`, or to a file
under `__tests__/`, `__mocks__/` or `src/test/`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a test file

- **GIVEN** `expect(screen.getByText('Inbox'))` in `__tests__/Inbox.component.test.tsx` of an app
- **WHEN** the repository's config lints it
- **THEN** `local/no-magic-string` reports nothing
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a test file is not judged by the magic-string rule"

### Requirement: MAGIC-08 — A literal the language or the framework forces passes

`local/no-magic-string` SHALL NOT report a directive prologue (`'use client'`), an operand of a
comparison with a `typeof` expression, or the initializer of an exported route segment config
(`config`, `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`, `runtime`, `preferredRegion`,
`maxDuration`) in a file of an app's `src/app/` or its `src/middleware.ts`. It follows the
recommendation of open question Q5.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a directive

- **GIVEN** `'use client'` as the first statement of a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a directive prologue"

#### Scenario: a typeof comparison

- **GIVEN** `typeof value === 'string'` in a helper
- **WHEN** the file is linted
- **THEN** nothing is reported, and `value === 'string'` is
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes the operand of a typeof comparison only"

#### Scenario: a route segment export

- **GIVEN** `export const config = { matcher: ['/((?!_next).*)'] }` in `apps/web/src/middleware.ts`,
  and the same export in a helper of the app's routing seam
- **WHEN** each file is linted
- **THEN** the first passes and the second is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a Next.js route segment export in a route file only"

### Requirement: MAGIC-09 — The closed accessibility vocabulary passes

`local/no-magic-string` SHALL NOT report the literal value of a `role` or `accessibilityRole`
attribute, or of an `aria-*` attribute whose WAI-ARIA value type, as `aria-query` lists it, is a
token, a token list, a boolean or a tristate. It SHALL report the literal value of a free-text
`aria-*` attribute (`aria-label`, `aria-valuetext`, `aria-roledescription`, `aria-placeholder`).
It follows the recommendation of open question Q1.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a role and a token attribute

- **GIVEN** `<div aria-live="polite" role="status" />` and `<Pressable accessibilityRole="button" />`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes a role and a token aria attribute"

#### Scenario: a free-text attribute

- **GIVEN** `<button aria-label="Close" />`
- **WHEN** the file is linted
- **THEN** the label is reported: it is copy, and goes through `t()`
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "refuses a free-text aria attribute"

### Requirement: MAGIC-10 — The type of an intrinsic button or input passes

`local/no-magic-string` SHALL NOT report the literal `type` of an intrinsic `<button>` or
`<input>` element, and SHALL report a literal `type` given to a component. It follows the
recommendation of open question Q2.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an intrinsic element and a component

- **GIVEN** `<button type="button" />` and `<Button type="submit" />`
- **WHEN** the file is linted
- **THEN** the first passes and the second is reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes the type of an intrinsic button or input only"

### Requirement: MAGIC-11 — The empty string passes

`local/no-magic-string` SHALL NOT report the empty string `''`, and SHALL report a string made
only of whitespace or separators, a template literal's text included. It follows the
recommendation of open question Q6.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an empty and a blank string

- **GIVEN** `text.replace(PATTERN, '')`, `{' '}` and `` `${a} ${b}` `` in a component
- **WHEN** the file is linted
- **THEN** `''` passes and the other two are reported
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "passes the empty string and refuses a blank or a separator"

### Requirement: MAGIC-12 — No allowlist, and no comment silences the rule

`local/no-magic-string` SHALL take no option and read no file of exempted values or paths. The
config SHALL set `linterOptions.noInlineConfig` on the source of every app and package, so an
`eslint-disable` comment there silences no rule, this one included.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the rule's schema

- **GIVEN** the local plugin
- **WHEN** the rule's `meta.schema` is read
- **THEN** it accepts no option
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "takes no option"

#### Scenario: a disable comment

- **GIVEN** `// eslint-disable-next-line local/no-magic-string` above `<Button variant="primary" />`
  in a fixture app's component
- **WHEN** the repository's config lints it
- **THEN** the literal is still reported
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a disable comment in an app's source silences no rule"

### Requirement: MAGIC-13 — Every app and package is judged by pattern

The ESLint config SHALL wire `local/no-magic-string` over `apps/*/src/**` and
`packages/*/src/**`, for `ts`, `tsx`, `mts`, `mjs`, `js` and `jsx` files, with no app or package
named, so one added under `apps/` or `packages/` is judged with no config change
(code-standards §24).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a new app and a new package

- **GIVEN** the fixture app and the fixture package under `eslint-local-rules/__fixtures__/`,
  each with a component that holds `variant="primary"`
- **WHEN** the config built for that folder lints them
- **THEN** each literal is reported by `local/no-magic-string`
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app and a new package inherit the magic-string rule"

### Requirement: MAGIC-14 — Each literal family has one owner

`local/no-magic-string` SHALL NOT report a number. Check (C) of `verify:maps`, the colour audit,
SHALL be removed, and so SHALL `local/no-inline-tailwind-classname`. A colour string and a class
string outside their files are then reported by `local/no-magic-string` alone. Numbers stay with
`no-magic-numbers` and its whole-tree mirror, check (B) of `verify:maps`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a number

- **GIVEN** `setTimeout(run, 800)` in a hook
- **WHEN** the file is linted
- **THEN** `local/no-magic-string` reports nothing, and `no-magic-numbers` reports the number
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "leaves a number to no-magic-numbers"

#### Scenario: a colour string

- **GIVEN** a tree whose component holds `'#ff0000'`
- **WHEN** `verify:maps` runs over it with `--root`
- **THEN** it reports no colour, and the lint case of the same line reports it as a string
- **Test:** `scripts/verify-maps.test.mjs` › "leaves a colour string to the magic-string rule"

#### Scenario: the retired view rule

- **GIVEN** the local plugin
- **WHEN** its rules are listed
- **THEN** `no-inline-tailwind-classname` is not among them
- **Test:** `eslint-local-rules/magic-string.cases.mjs` › "the plugin no longer carries no-inline-tailwind-classname"

### Requirement: MAGIC-15 — The report measures a backlog with the rule's own classifier

`pnpm report:magic-strings` SHALL print, for the non-test source of every app and package, each
literal kind with its count, its files and the owner its constant moves to, and the literals
two or more owners of one app or package repeat. It SHALL classify with the detector
`local/no-magic-string` uses, so the literals it counts as refused are the ones the rule
reports. It writes nothing, and exits 0 whatever it finds: the rule is the gate.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a planted literal of every kind

- **GIVEN** a tree whose app source holds one literal of every kind of MAGIC-01 and one of every
  allowed context
- **WHEN** the report runs over it with `--root`
- **THEN** each kind is counted once, under its owner
- **Test:** `scripts/report-magic-strings.test.mjs` › "counts a planted literal of every kind under its owner"

#### Scenario: the report and the rule agree

- **GIVEN** the same tree
- **WHEN** the report runs and ESLint lints it with the repository's config
- **THEN** the report's refused literals are exactly the rule's reports, by file and line
- **Test:** `scripts/report-magic-strings.test.mjs` › "counts as refused exactly what the rule reports"
