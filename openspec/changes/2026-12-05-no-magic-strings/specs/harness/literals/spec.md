# Delta: harness/literals

> **Change:** `2026-12-05-no-magic-strings`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`LIT`, governing `eslint-local-rules/literal.detect.mjs`, `scripts/report-literals.mjs`,
`scripts/verify-i18n-keys.mjs` and `scripts/i18n-move-key.mjs`, and derived from
`docs/code-standards.md` §7 and §15.1. Its row joins the table of `openspec/README.md` § 2.1. It
is apart from harness/lint-rules on purpose: that spec holds the lint hardening of the same wave,
and this one the literal family. Where harness/lint-rules already built a piece the family needs,
the family extends it rather than spelling it twice: the golden test of the scaffolding skills
(LINT-13), the recipe test (LINT-12), the one-file check (LINT-12), and the constant and type file
names of its detectors (LINT-06, LINT-08).

Its purpose: every literal value of the source lives where its kind belongs, and an agent that
writes one elsewhere is told where, in the report itself. The family has four members, one rule
each, over one classifier that gives every literal exactly one kind:

| Member                              | Kinds                                    | Owner rule                 |
| ----------------------------------- | ---------------------------------------- | -------------------------- |
| No magic values                     | strings and numbers outside their owner | `local/no-magic-value`     |
| No magic values (visual)            | a raw colour                             | `local/style-token-values` |
| No literal UI strings               | user-facing copy                         | `local/no-ui-literal`      |
| Translation keys mirror their owner | a catalog node, leaf or key              | `pnpm verify:i18n-keys`    |

No layer, folder, home, seam, token source, catalog or key root of the repository is written in
the classifier or the gate. They read the layers and their blocks from
`.agents/contracts/architecture.json`, through the questions of LIT-28 that its one reader
`eslint-local-rules/architecture.detect.mjs` answers, and every other repository path from the
literals contract, `literals.json` (LIT-27). A rule that takes a kind or a declaration over says
so in the config block that turns it on (LIT-29). What the classifier does hold is syntax: the
file suffixes and test-file patterns of code-standards §3, which every local rule reads, and the
sets of LIT-18. The template's values are named below where a requirement needs one; a
repository with other contracts gets its own owners and destinations.

Every lint case below lints a source under the path it stands for, as the other cases files of
`eslint-local-rules/` do. A scenario whose title starts "refuses" expects one report, by the rule
that owns that kind (LIT-20), and the report names the kind and its fix (LIT-22).

## ADDED Requirements

### Requirement: LIT-01 — A string outside the allowed contexts fails lint

`local/no-magic-value` SHALL report, at `error`, every string literal, every template literal
whose text parts are not all empty, a template literal type among them (outside a type file, as
LIT-05 says), and every JSX text child that is not blank, in the non-test
source of an app or a package, that sits in none of the contexts LIT-03 to LIT-12 allow, and that
no other rule owns by LIT-20: not a raw colour (LIT-13), not anything `local/no-ui-literal`
reports, whatever its position (LIT-14), and not a literal of a kind or a declaration handed over
for that file (LIT-29).

**Evidence:** `eslint-local-rules/literal.detect.mjs:508-569`, `eslint-local-rules/literal.detect.mjs:528-531`, `eslint-local-rules/no-magic-value.rule.mjs:134-143`, `eslint-local-rules/rule-sets.constant.mjs:634-643`

#### Scenario: a JSX prop value

- **GIVEN** `<Button variant="primary" />` in a component of a screen of the web app
- **WHEN** the file is linted
- **THEN** the value is reported as a JSX prop
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal JSX prop value"

#### Scenario: a class string outside a style file

- **GIVEN** `className="flex-none"` in a component, and `isOpen ? 'flex-1' : 'flex-none'` in a hook
- **WHEN** each file is linted
- **THEN** each class string is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a class string outside a style file"

#### Scenario: a glyph as a JSX text child

- **GIVEN** `<Text>×</Text>` in a component
- **WHEN** the file is linted
- **THEN** the glyph is reported as a value, and `<Text>{label}</Text>` is not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a glyph written as a JSX text child"

#### Scenario: a comparison and a switch case

- **GIVEN** `status === 'active'` and `case 'archived':` in an adapter
- **WHEN** the file is linted
- **THEN** both literals are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal compared or switched on"

#### Scenario: an object value, a default and a fallback

- **GIVEN** `{ kind: 'inbox' }`, `({ tone = 'neutral' })` and `value ?? 'none'` in a component
- **WHEN** the file is linted
- **THEN** the three literals are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal object value, default or fallback"

#### Scenario: the domain kinds

- **GIVEN** `router.push('/items')`, `storage.getItem({ key: 'app.theme' })`,
  `addEventListener('keydown', h)`, `new Error('not configured')`, `{ code: 'NOT_FOUND' }`,
  `console.warn('no consent')` and `process.env['SUPABASE_URL']` in a lib seam
- **WHEN** the file is linted
- **THEN** each is reported with its kind: route path, storage key, event name, error message,
  error code, log message, env var name
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a route path, a storage key, an event name, an error, a log message and an env var name"

#### Scenario: a template literal

- **GIVEN** `` `${base}/items` `` and `` `${a}${b}` `` in a helper
- **WHEN** the file is linted
- **THEN** the first is reported and the second, whose text parts are all empty, is not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a template literal with text"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a template literal made only of substitutions"

#### Scenario: a template literal type

- **GIVEN** `` `item-${string}` `` and `` `${string}` `` as parameter types in a helper, and
  `` `item-${string}` `` in a type file
- **WHEN** each file is linted
- **THEN** the first is reported as a literal type outside a type file; the second, whose text
  parts are all empty, and the one in the type file are not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a template literal type with text outside a type file"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a template literal type made only of substitutions"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a template literal type with text in a type file"

#### Scenario: a header name at the end of a chain

- **GIVEN** `request.headers.get('x-forwarded-for')` and `headers.get('x-request-id')` in a lib seam
- **WHEN** the file is linted
- **THEN** both are reported as a header name, the object of the call read at the end of its chain
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a header name read from a headers object, at the end of a chain too"

#### Scenario: a tagged template

- **GIVEN** `` sql`select count(*) from items` `` in a helper
- **WHEN** the file is linted
- **THEN** its text is reported as a tagged template's: no context of LIT-03 to LIT-12 passes it
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses the text of a tagged template"

#### Scenario: a string in a function's own const

- **GIVEN** `const prefix = 'ph_'` inside a function of a `*.helper.ts`
- **WHEN** the file is linted
- **THEN** the literal is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a string in a function's own const"

#### Scenario: a literal type written inline

- **GIVEN** `useState<'idle' | 'busy'>()` in a hook, and a parameter typed `{ mode: 'light' | 'dark' }`
- **WHEN** each file is linted
- **THEN** each literal type is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal type written inline outside a type file"

#### Scenario: a CSS value outside a style file

- **GIVEN** `{ width: '100%' }` in a component and `fill="none"` on an SVG element
- **WHEN** the file is linted
- **THEN** both are reported (open question Q3)
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a CSS value outside a style file"

#### Scenario: a vendor prop value

- **GIVEN** `<Modal animationType="fade" />` in a mobile `ui/` block, and `Platform.OS === 'ios'`
- **WHEN** the file is linted
- **THEN** both are reported (open question Q4)
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a vendor's own string outside its seam's constant file"

### Requirement: LIT-02 — A number outside the allowed contexts fails lint

`local/no-magic-value` SHALL report, at `error`, every numeric literal of the non-test source of
an app or a package that sits in none of the contexts LIT-03 to LIT-08 allow and belongs to no
declaration another rule owns (LIT-20), object property values included. It SHALL NOT report
`-1`, `0`, `1` or `2` as a value, an array index, or the index of an indexed access type, in JSX
as anywhere else. As a literal type (`0 | 1`) a number is a type, which LIT-05 places: outside a
type file it is refused as a literal type, and so is a value in a type file. It follows the
recommendation of open question Q7.

**Evidence:** `eslint-local-rules/literal.detect.mjs:552-558`, `eslint-local-rules/literal.constant.mjs:82`, `eslint-local-rules/literal.detect.mjs:179-182`, `eslint-local-rules/literal.detect.mjs:532-535`, `eslint-local-rules/rule-sets.constant.mjs:7`

#### Scenario: an object value and a function's own const

- **GIVEN** `{ opacity: 0.7 }` in a component and `const staleTimeMs = 30_000` inside a function
- **WHEN** each file is linted
- **THEN** both numbers are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a number as an object value or in a function's own const"

#### Scenario: a number in a JSX expression container

- **GIVEN** `<Icon size={28} />` and `<Text numberOfLines={1} />` in a component
- **WHEN** the file is linted
- **THEN** `28` is reported and `1` is not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a number in JSX past the -1 to 2 that pass everywhere"

#### Scenario: the numbers that pass

- **GIVEN** `items[3]`, `list.at(-1)`, `count + 1` and `type Second = Pair[1]` in a helper
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes -1 to 2, an array index and a type index"

### Requirement: LIT-03 — Import and export specifiers pass

`local/no-magic-value` SHALL NOT report the specifier of an `import`, an `export … from`, an
`import()`, a `require()`, a `vi.mock` or `vi.importActual`, an `import('…')` type, or a
`declare module`.

**Evidence:** `eslint-local-rules/literal.detect.mjs:154-172`, `eslint-local-rules/literal.detect.mjs:521`, `eslint-local-rules/literal.constant.mjs:56-64`

#### Scenario: every module specifier

- **GIVEN** one of each in a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes every module specifier"

### Requirement: LIT-04 — A value inside a constant file passes

`local/no-magic-value` SHALL NOT report a string or a number in a constant file, as
harness/lint-rules LINT-06 names one (`CONSTANT_FILE`: a `*.constant.*` or `*.style.*` file of any
JavaScript or TypeScript extension, and a declaration file). A raw colour there stays refused by
LIT-13, and copy in a file of the contract's `ui` layer by LIT-14.

**Evidence:** `eslint-local-rules/literal.detect.mjs:94-102`, `eslint-local-rules/constant-rules.constant.mjs:8`, `eslint-local-rules/style-positioning.detect.mjs:101-110`, `eslint-local-rules/literal.detect.mjs:361-368`

#### Scenario: a constant file

- **GIVEN** `export const BUTTON_VARIANT = { PRIMARY: 'primary' } as const` and
  `export const TOAST_DURATION_MS = 4_000` in a `*.constant.ts`
- **WHEN** the file is linted
- **THEN** `local/no-magic-value` reports nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a value inside a constant file"

### Requirement: LIT-05 — A literal type inside a type file passes

`local/no-magic-value` SHALL NOT report a string or number literal in a type position of a type
file, as harness/lint-rules LINT-08 names one (`TYPE_FILE`: `*.type.ts`, and a declaration file,
which the family does not judge): a union, a property's type, a `Pick` or `Omit` key, a template
literal type, a quoted member name. Nor SHALL it report the initializer of an enum member there:
harness/lint-rules LINT-08 puts every `enum` in a type file, and the enum is what names its value
(open question Q10, decided). Any other value in a type file stays refused.

**Evidence:** `eslint-local-rules/literal.detect.mjs:532-535`, `eslint-local-rules/literal.detect.mjs:536-541`, `eslint-local-rules/literal.detect.mjs:551`, `eslint-local-rules/type-placement.constant.mjs:3`

#### Scenario: a type file

- **GIVEN** `export type StatusType = 'active' | 'archived'`, `Pick<IItem, 'title'>` and
  `type PageSizeType = 10 | 20` in a `*.type.ts`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a literal type inside a type file"

#### Scenario: an enum in a type file

- **GIVEN** `export enum ItemAgeUnitEnum { DAYS = 'days', HOURS = 'hours' }` in a `*.type.ts`, and
  `export const AGE_UNIT = { DAYS: 'days' } as const` in the same file
- **WHEN** the file is linted
- **THEN** the enum's values pass, and the const object's value is reported as a value in a type
  file
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes an enum member's value inside a type file, and no other value"

### Requirement: LIT-06 — A value inside a style file passes

`local/no-magic-value` SHALL NOT report a string or a number in a file named `*.style.ts` or
`*.style.tsx`, or under the token source the literals contract names (`packages/tokens/src` in the
template). What a style file holds is judged by the styling rules.

**Evidence:** `eslint-local-rules/literal.detect.mjs:94-102`, `eslint-local-rules/constant-rules.constant.mjs:8`

#### Scenario: a style file

- **GIVEN** `export const ROOT = 'flex items-center gap-2'` and `{ opacity: 0.7 }` in a
  `*.style.ts`
- **WHEN** the file is linted
- **THEN** `local/no-magic-value` reports nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a value inside a style file"

### Requirement: LIT-07 — A typed translation key passes

`local/no-magic-value` SHALL NOT report the value of the `key` property of the one object a call
to `t` takes (`ITranslateParams` of `packages/i18n`, the shape harness/lint-rules LINT-09 gave
it), when `t` is bound by destructuring, or reached as a member, of the value a function imported
from the translator seam the literals contract names (`@/lib/i18n/` in the template) returns. The
compiler holds that value to `TranslationKeyType`. It SHALL report the same call when `t` comes
from anywhere else, and the value of any other property of that object.

**Evidence:** `eslint-local-rules/literal.detect.mjs:212-235`, `eslint-local-rules/literal.detect.mjs:199-209`, `eslint-local-rules/literal.detect.mjs:545-547`, `.agents/contracts/literals.json:14`

#### Scenario: the seam's translator

- **GIVEN** `const { t } = useAppTranslator()`, imported from `@/lib/i18n/useAppTranslator.hook`,
  and `t({ key: 'helper.cancel' })`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the key of the one object the seam's translator takes"

#### Scenario: another function named t

- **GIVEN** `const t = ({ key }) => key` declared in the file, and `t({ key: 'helper.cancel' })`
- **WHEN** the file is linted
- **THEN** the key is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a key given to a t that is not the seam's translator"

### Requirement: LIT-08 — A test is not judged

No rule of the family SHALL apply to a test file, as harness/lint-rules LINT-06's `TEST_FILE`
names one, the one definition every rule of the family reads: a file named `*.test.*`, `*.spec.*` or
`*.cases.mjs`, or a file under `__tests__/`, `__mocks__/`, `__fixtures__/` or `src/test/`.

**Evidence:** `eslint-local-rules/constant-rules.constant.mjs:12-13`, `eslint-local-rules/literal.detect.mjs:97`, `eslint-local-rules/literal.detect.mjs:363`, `eslint-local-rules/style-positioning.detect.mjs:83-88`, `eslint-local-rules/style-positioning.detect.mjs:105`

#### Scenario: a test file

- **GIVEN** `expect(screen.getByText('Inbox'))`, `'#ff0000'` and `{ retries: 3 }` in
  `__tests__/Inbox.component.test.tsx` of an app
- **WHEN** the repository's config lints it
- **THEN** no rule of the family reports anything
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a test file is not judged by the literal rules"

#### Scenario: a fixture

- **GIVEN** a view and a style file under a block's `__fixtures__/`, and a test under its
  `__tests__/`
- **WHEN** `local/style-token-values` asks whether it judges them
- **THEN** it judges none, as `TEST_FILE` names all three tests
- **Test:** `eslint-local-rules/index.test.mjs` › "token-values judges no fixture, as no rule of the literal family does"

### Requirement: LIT-09 — A literal the language or the framework reads statically passes

`local/no-magic-value` SHALL NOT report a directive prologue (`'use client'`), an operand of a
comparison with a `typeof` expression, or the initializer of an export Next.js reads before the
module runs, which are the names harness/lint-rules LINT-06 lets a framework file export, in the
files it names (`FRAMEWORK_EXPORTS`, the owner's decision 9): the route segment config, the names
Next's segment config schema reads and LINT-06 holds equal to it (`dynamic`, `dynamicParams`,
`fetchCache`, `maxDuration`, `preferredRegion`, `revalidate`, `runtime`,
`unstable_dynamicStaleTime`, `unstable_instant`), in a page, a layout, a route handler or a metadata
file of `src/app/`, and `config` in `src/middleware.ts` or `src/proxy.ts`. The family keeps no
second list of those files: a route layer or a root-file list in a contract would be a second
owner of the same fact. Nor SHALL it report a string inside the options of a call of a loader
imported from `next/font/*`, which Next's compiler refuses as anything but a written literal: the
loader is known by its import, not by the callee's name, and a number there is judged as any
other (the owner's answer to C5, proposal § Decided questions). Next 16 removed the route-level
`experimental_ppr` for `cacheComponents`, so it is no framework name. It SHALL
judge the values of `metadata`, `viewport` and Expo Router's `unstable_settings` as any other:
harness/lint-rules lets a route file declare them (LINT-06), and none is read statically, so a
title comes from the catalog and a value from a constant. It follows the recommendation of open
question Q5.

**Evidence:** `eslint-local-rules/literal.detect.mjs:522`, `eslint-local-rules/literal.detect.mjs:251-259`, `eslint-local-rules/literal.detect.mjs:282-289`, `eslint-local-rules/literal.detect.mjs:298-304`, `eslint-local-rules/constant-rules.constant.mjs:54-83`

#### Scenario: a directive

- **GIVEN** `'use client'` as the first statement of a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a directive prologue"

#### Scenario: a typeof comparison

- **GIVEN** `typeof value === 'string'` in a helper
- **WHEN** the file is linted
- **THEN** nothing is reported, and `value === 'string'` is
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the operand of a typeof comparison"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a comparison with no typeof operand"

#### Scenario: a segment config, a root file's config and metadata

- **GIVEN** `export const revalidate = 60` in a route file, `export const config = { matcher: ['/((?!_next).*)'] }`
  in `apps/web/src/middleware.ts`, the same `config` in a helper of the routing seam, and
  `export const metadata = { title: 'Items' }` in a route file
- **WHEN** each file is linted
- **THEN** the first two pass, and the helper's `config` and the metadata title are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a Next.js segment config in a route file"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the config of a middleware, a file LINT-06's framework list names"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a segment export outside the files its framework reads"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses the values of metadata, which no framework reads statically"
- **Test:** `eslint-local-rules/constant-rules.cases.mjs` › "a segment config name Next no longer reads is refused in a route file"

#### Scenario: a font loader's options

- **GIVEN** `localFont({ display: 'swap', src: './fonts/inter.woff2' })` with `localFont` imported
  from `next/font/local`, and the same call to a `localFont` the file declares itself
- **WHEN** each file is linted
- **THEN** the loader's options pass, and the other call's are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the options of a call of a next/font loader"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses the options of a call named like a loader that next/font does not export"

### Requirement: LIT-10 — The closed accessibility vocabulary passes

`local/no-magic-value` SHALL NOT report the literal value of a `role` or `accessibilityRole`
attribute, or of an `aria-*` attribute whose WAI-ARIA value type, as `aria-query` lists it, is a
token, a token list, a boolean or a tristate; a branch of a condition and the operand a logical
expression falls back to are the attribute's value too. It SHALL NOT report a quoted property key
that `aria-query` lists as an ARIA attribute, the name a block destructures an attribute it
forwards under (`{ 'aria-controls': ariaControls }`); any other quoted key it reports. A
free-text attribute (`aria-label`, `aria-valuetext`, `aria-roledescription`, `aria-placeholder`)
is copy, judged by LIT-14. It follows the recommendation of open question Q1, and the owner's
answer to C4 (proposal § Decided questions).

**Evidence:** `eslint-local-rules/literal.detect.mjs:329-336`, `eslint-local-rules/literal.detect.mjs:563-564`, `eslint-local-rules/literal.detect.mjs:292-296`, `eslint-local-rules/literal.constant.mjs:103`

#### Scenario: a role and a token attribute

- **GIVEN** `<div aria-live="polite" role="status" />` and `<Pressable accessibilityRole="button" />`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a role and a token aria attribute"

#### Scenario: a token a condition chooses

- **GIVEN** `<div aria-live={isAlert ? 'assertive' : undefined} role={kind ?? 'status'} />` and
  `<Icon name={open ? 'eye-off' : 'eye'} />`
- **WHEN** the file is linted
- **THEN** the role and the `aria-live` token pass, and the two icon names are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a role and a token aria attribute a condition chooses"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses the values a condition chooses for an attribute no vocabulary closes"

#### Scenario: an ARIA attribute name as a quoted key

- **GIVEN** `({ 'aria-controls': ariaControls, 'aria-pressed': ariaPressed })` in a ui block, and
  `({ 'aria-colour': policy, 'Cache-Control': policy })` in a helper
- **WHEN** each file is linted
- **THEN** the block's keys pass, and the helper's two keys are reported as quoted keys
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a quoted key that aria-query lists as an ARIA attribute"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a quoted key aria-query does not list"

### Requirement: LIT-11 — A token of a closed platform vocabulary passes

`local/no-magic-value` SHALL NOT report the literal value of an attribute whose vocabulary the
HTML or React Native platform closes and React types, when the value is one of that
vocabulary's tokens, whatever element carries it; the value check, not the element, decides:

- HTML: `type` of a button or an input, `autoComplete`, `inputMode`, `enterKeyHint`, `target`
  and `rel`;
- React Native's `TextInput`: `keyboardType`, `autoCapitalize`, `textContentType` and
  `returnKeyType`.

It SHALL report a value outside that vocabulary under the same name, such as `<Chip type="warning" />`.
It follows the recommendation of open question Q2.

**Evidence:** `eslint-local-rules/literal.constant.mjs:128-267`, `eslint-local-rules/literal.detect.mjs:333-335`, `eslint-local-rules/literal.detect.mjs:563-564`

#### Scenario: platform tokens and a value outside them

- **GIVEN** `<button type="button" />`, `<Button type="submit" />`, `<a rel="noopener" target="_blank" />`,
  `<TextInput keyboardType="email-address" />` and `<Chip type="warning" />`
- **WHEN** the file is linted
- **THEN** only `warning` is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a token of a closed platform vocabulary"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a value outside the platform vocabulary under the same name"

### Requirement: LIT-12 — The JSX space passes, and the empty string is a constant

`local/no-magic-value` SHALL NOT report `' '` as the whole expression of a JSX child container
(`{' '}`, the JSX idiom for a space between inline elements). It SHALL report the empty string
`''`, which is a value like any other and reads from its one shared constant, `EMPTY_TEXT` of
`@app/core`, or a package's own where that package cannot import the core; and any other string
made only of whitespace or separators, a template literal's text included. It follows the owner's
answer to open question Q6 (proposal § Decided questions).

**Evidence:** `eslint-local-rules/literal.detect.mjs:559`, `eslint-local-rules/literal.detect.mjs:565-567`, `packages/core/src/utils/text.constant.ts:6`, `packages/core/src/index.ts:95`, `packages/tooling/src/text.constant.mjs:4`

#### Scenario: the JSX space, an empty string and a separator

- **GIVEN** `<Text>{name}{' '}{age}</Text>` in a component, and `text.replace(PATTERN, '')` and
  `` `${a} / ${b}` `` in a helper
- **WHEN** each file is linted
- **THEN** `{' '}` passes, and the empty string and the separator are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the JSX space"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses the empty string, a value like any other"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a separator"

### Requirement: LIT-13 — A raw colour lives only in the tokens

`local/style-token-values` SHALL report, at `error`, a string that is a hex colour or a colour
function (`rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`)
in every non-test source file of an app or a package outside the token source the literals
contract names (`packages/tokens/src` in the template): views and style files as today, and
constant files, helpers, hooks and package modules too. A module-scope constant whose value is a
raw colour is this rule's alone (LIT-20).

**Evidence:** `eslint-local-rules/style-positioning.detect.mjs:101-110`, `eslint-local-rules/style-positioning.detect.mjs:185-188`, `eslint-local-rules/style-positioning.detect.mjs:476-481`, `eslint-local-rules/style-positioning.detect.mjs:510-518`, `eslint-local-rules/rule-sets.constant.mjs:634-643`

#### Scenario: a brand colour in a constant file

- **GIVEN** `export const GOOGLE_BLUE = '#4285F4'` in a `ui/` block's `*.constant.ts`
- **WHEN** the file is linted
- **THEN** `local/style-token-values` reports it, and `local/no-magic-value` does not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a raw colour in a constant file"

#### Scenario: a colour in a package and in the tokens

- **GIVEN** `'rgba(0, 0, 0, 0.5)'` in a module of a package, and the same string in
  `packages/tokens/src`
- **WHEN** each file is linted
- **THEN** the first is reported and the second is not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a raw colour in any package but the tokens"

#### Scenario: a colour a view holds outside its styles

- **GIVEN** `const ACCENT = '#ff0000'` read by a style in a ui block, and `style={{ color: '#ff0000' }}`
  in another
- **WHEN** each file is linted
- **THEN** each colour is reported once: a view's colour outside its styles is judged too, and a
  colour its style walk reported is not reported again
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a raw colour a view holds outside its styles, once"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a raw colour in a view style once, not twice"

#### Scenario: a colour in a JSX attribute

- **GIVEN** a ui component holding `<Foo tone="#ff0000" />`, `<Foo tone={on ? '#ff0000' : null} />`,
  `<Foo options={{ tint: '#ff0000' }} />`, `<Foo onPress={() => paint('#ff0000')} />`,
  `<Foo icon={<Bar tone="#ff0000" />} />` and `<a href="#add">`
- **WHEN** the file is linted
- **THEN** the five colours are reported, and the fragment the `href` holds directly is not: it
  spells like a colour and is none
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a raw colour in any JSX attribute, and leaves the fragment an href holds"

### Requirement: LIT-14 — User-facing copy comes from the catalogs

`local/no-ui-literal` SHALL report, at `error`, in every `.tsx` file of an app and in the `.ts`
files of the copy layer the literals contract names (the `ui` layer in the template), except
tests and `*.style.ts`, a value that holds a word of two or more letters and is:

- a JSX text child, or a string child of a JSX expression container;
- the literal value of `accessibilityHint`, `accessibilityLabel`, `alt`, `aria-description`,
  `aria-label`, `aria-placeholder`, `aria-roledescription`, `aria-valuetext`, `label`,
  `placeholder` or `title`;
- in a copy layer file, a default parameter, object property or variable whose name ends in
  `label`, `title`, `message`, `text`, `placeholder`, `hint`, `description`, `heading` or
  `caption`, the match ignoring case, when the value reads as copy (it starts with a capital and a
  lowercase letter, holds whitespace, or holds a non-ASCII character). A default parameter is
  judged by its name, as a property or a variable is; where Certifipago's merged rule judges
  default parameters by its own option (`always: true`), its adoption records that difference.

A value is judged where its outermost wrapper stands, read through `as`, `satisfies`, a type
assertion, `!` and parentheses with the constant classifier's one set of wrappers, so a cast
changes no owner.

These are the semantics of Certifipago's `local/no-ui-literal`, but for its set of untranslated
values, which this rule does not have. What the set exempted, text every locale writes alike (the
product's name, a language's own name), is a catalog entry like any other text, under the
`brand` root: a view reads it through the translator (`t({ key: 'brand.appName' })`), and a context no
translator reaches reads `APP_NAME`, which `packages/i18n` derives from that same entry (I18N-06,
as the sequel change of Q9 amends it from `app.name` to `brand.appName`). A literal that writes
such a text is reported as copy, with no exemption and no suggestion (LIT-23). A module-scope
constant whose value is copy is this rule's alone (LIT-20).

This rule and LIT-01 call one predicate of the classifier, so what this rule does not report is
never dropped: a file or an attribute a repository's copy rule skips (Certifipago's video
attributes) is not copy, and `local/no-magic-value` judges it.

**Evidence:** `eslint-local-rules/literal.detect.mjs:373-384`, `eslint-local-rules/literal.detect.mjs:361-368`, `eslint-local-rules/no-ui-literal.rule.mjs:68-80`, `eslint-local-rules/rule-sets.constant.mjs:644-647`, `eslint-local-rules/constant-classifier.detect.mjs:173-176`

#### Scenario: a JSX text and a copy attribute

- **GIVEN** `<Text>Inbox</Text>` and `<button aria-label="Close" />` in a component
- **WHEN** the file is linted
- **THEN** `local/no-ui-literal` reports both, and `local/no-magic-value` reports neither
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a JSX text and a copy attribute as copy"

#### Scenario: a copy default in a ui block

- **GIVEN** `({ emptyLabel = 'Nothing here' })` in a `ui/` component and
  `export const SUBMIT_LABEL = 'Save'` in that block's `*.constant.ts`
- **WHEN** each file is linted
- **THEN** both are reported as copy
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a copy default in a ui block"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a copy constant in a ui block"

#### Scenario: copy behind a cast

- **GIVEN** `'Save' as const` and `('Cancel' satisfies string)` as copy constants of a `ui/`
  block, and `aria-label={'Close' as const}` in its component
- **WHEN** each file is linted
- **THEN** each is reported as copy
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a copy constant read through as, satisfies and parentheses"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a copy attribute read through as"

#### Scenario: the product's name written in a view

- **GIVEN** `<Text>App</Text>` in a component, where the catalog's product name is `App`
- **WHEN** the file is linted
- **THEN** it is reported as copy, with no exemption and no suggestion
- **Test:** `eslint-local-rules/literal.cases.mjs` › "exempts no copy value, the product's name included"

#### Scenario: copy under names that hold no copy word

- **GIVEN** `export const LABELS = { SAVE: 'Save item' } as const` in a constant file of a ui block
- **WHEN** the file is linted
- **THEN** no rule reports it: neither `LABELS` nor `SAVE` ends in a copy word, and
  `local/no-magic-value` judges no constant file
- **Test:** Not covered — a limit of the approved text, which judges a copy layer's value by the
  name that holds it; a rule that judged copy by its value alone would change LIT-14, and is the
  owner's to ask for

### Requirement: LIT-15 — Every catalog node hangs from the block that owns it

`pnpm verify:i18n-keys` SHALL fail on a catalog of the catalog folder the literals contract names
(`packages/i18n/src/locales/` in the template) holding a node whose root is neither the id of a
layer the layer contract gives blocks nor a key root the literals contract names for text no
block owns (`helper` and `brand` in the template), or whose next segment names no block of that
layer in any app. For the template's contracts the block roots are `screens`, `providers`,
`containers`, `templates`, `ui`, `services` and `lib`; a block's child that holds blocks continues
the path, as `screens.<Screen>.components.<Component>`. It follows the recommendation of open question Q9 for
when it joins `pnpm validate`.

**Evidence:** `scripts/verify-i18n-keys.mjs:282-296`, `scripts/verify-i18n-keys.mjs:270-278`, `scripts/verify-i18n-keys.mjs:113-144`, `scripts/verify-i18n-keys.mjs:442-457`

#### Scenario: a node with no owner

- **GIVEN** a planted tree whose catalog holds `items.title`, `screens.Gone.title`,
  `templates.AuthTemplate.title`, `providers.Theme.label` and `services.Auth.error.rateLimited`,
  and whose app has the template `AuthTemplate`, the service `Auth`, no screen `Gone` and no
  provider `Theme`
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports `items.title`, `screens.Gone.title` and `providers.Theme.label`, each with
  the owner it lacks, and exits 1
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses a node whose root or block the contract does not hold"

#### Scenario: another contract

- **GIVEN** a planted tree whose contract names a block layer `features` and whose catalog holds
  `features.Billing.title` with an app folder for that block
- **WHEN** the gate runs over it with `--root`
- **THEN** nothing is reported
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "reads the roots from the repository's contract"

### Requirement: LIT-16 — No catalog key is unused

`pnpm verify:i18n-keys` SHALL fail on a catalog leaf whose full path no non-test source file of
an app or a package names as a string literal or as a member chain read off an imported catalog
(`en.app.name`), and that no template literal's leading text is a prefix of. It reads a file's
text, not its syntax, so a key quoted in a comment counts as named.

**Evidence:** `scripts/verify-i18n-keys.mjs:427-436`, `scripts/verify-i18n-keys.mjs:150-158`, `scripts/verify-i18n-keys.mjs:258-263`, `scripts/verify-i18n-keys.constant.mjs:25-28`

#### Scenario: an unused and a dynamic key

- **GIVEN** a planted catalog with `helper.retry`, used nowhere, and
  `screens.ItemsDashboard.status.active`, reached by `` t(`screens.ItemsDashboard.status.${status}`) ``
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports `helper.retry` only
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses an unused key and passes one a template literal reaches"

### Requirement: LIT-17 — A catalog's casing follows from its owners

`pnpm verify:i18n-keys` SHALL fail on a segment that breaks the casing: a block segment takes
the casing the contract gives its layer's blocks (PascalCase or kebab-case); every other segment
is camelCase, except a numeric index (`byCode.404`) and a snake_case enum value copied from the
database (`status.past_due`).

**Evidence:** `scripts/verify-i18n-keys.mjs:323-330`, `scripts/verify-i18n-keys.mjs:334-340`, `scripts/verify-i18n-keys.mjs:412-425`, `scripts/verify-i18n-keys.constant.mjs:33-35`

#### Scenario: a wrongly cased segment

- **GIVEN** a planted catalog with `screens.itemsDashboard.title`, `lib.Routing.label` and
  `helper.Retry-Label`, where the contract gives screens PascalCase and lib kebab-case
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports all three, and passes `helper.error.byCode.404`
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses a segment cased against the contract and passes the two exceptions"

### Requirement: LIT-18 — No allowlist of the project's values

The rules of the family SHALL take no option and read no list of exempted project values or
paths. The classifier SHALL hold two kinds of set, and no other:

- **The vocabularies a platform closes**, which pass a literal: the WAI-ARIA value types
  `aria-query` gives (LIT-10), the HTML and React Native tokens of LIT-11, and the names of the
  statically read framework exports of LIT-09. A test pins each to its platform's reference.
- **The kind-detection sets**, which only choose a refused literal's kind and so its message and
  destination: the storage, event, router, header, class-helper and log callees (the log set
  includes the template's console seam, `hostConsole`), and the copy attributes and names of
  LIT-14. None passes a literal: one that no set names is still refused, as kind `other`.

A hand-over (LIT-29) is no exemption either: it moves a literal to the rule whose detector
reports it, and that rule still refuses it. Whether a disable comment silences a rule is
harness/lint-rules' to decide, not this spec's.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the schemas

- **GIVEN** the local plugin
- **WHEN** the `meta.schema` of `no-magic-value` and `no-ui-literal` is read
- **THEN** each accepts no option
- **Test:** `eslint-local-rules/literal.cases.mjs` › "the literal rules take no option"

#### Scenario: the platform vocabularies

- **GIVEN** the classifier's platform vocabularies and LINT-06's segment config
- **WHEN** they are compared with the references the installed packages hold: React's DOM types
  for `type`, `inputMode`, `enterKeyHint` and `target`, axe-core's HTML autofill terms (the list
  jsx-a11y's `autocomplete-valid` reads, since React's types name only part of HTML's) for
  `autoComplete`, React Native's TextInput types for `keyboardType`, `returnKeyType`,
  `textContentType` and `autoCapitalize`, and Next's segment config schema
- **THEN** each token is one of its platform's; HTML's `rel` has no typed reference in either
  package and is not pinned, and the ARIA vocabulary is aria-query's own
- **Test:** `eslint-local-rules/platform-vocabulary.cases.mjs` › "every platform vocabulary is that platform's own"

#### Scenario: a literal no kind-detection set names

- **GIVEN** `audit.record({ event: 'item-archived' })` in a helper, a callee no kind-detection set names
- **WHEN** the file is linted
- **THEN** the literal is still reported, under the kind its syntax gives (`object-value`)
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a literal no kind-detection set names is still refused"

### Requirement: LIT-19 — Every app and package is judged by pattern

The ESLint config SHALL wire `local/no-magic-value` and `local/style-token-values` over
`apps/*/src/**` and `packages/*/src/**`, and `local/no-ui-literal` over `apps/*/src/**`, for
`ts`, `tsx`, `mts`, `mjs`, `js` and `jsx` files, with no app or package named, so one added later
is judged with no config change (code-standards §24).

**Evidence:** `eslint-local-rules/rule-sets.constant.mjs:631-648`, `eslint.config.mjs:391`

#### Scenario: a new app and a new package

- **GIVEN** the fixture app and the fixture package under `eslint-local-rules/__fixtures__/`,
  each with a module that holds `variant="primary"`, `'#ff0000'` and, in the app,
  `<Text>Inbox</Text>`
- **WHEN** the config built for that folder lints them
- **THEN** each literal is reported by the rule that owns its kind
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app and a new package inherit the literal rules"

### Requirement: LIT-20 — Each literal kind has one owner

The classifier SHALL give every literal one kind, and each SHALL be reported by one rule only,
the first row that holds it deciding:

| Order | What                                                                 | Owner                                         |
| ----- | -------------------------------------------------------------------- | --------------------------------------------- |
| 1     | A raw colour outside the token source, a module-scope constant's value included (LIT-13, LIT-06) | `local/style-token-values` |
| 2     | Copy, as `local/no-ui-literal`'s own predicate finds it, a module-scope constant's value included | `local/no-ui-literal` |
| 3     | A module-scope constant that `local/constant-placement`'s own detector reports for the file, its other literals included, where its hand-over is declared (LIT-29) | `local/constant-placement` (harness/lint-rules, LINT-06) |
| 4     | A declaration that the type placement rule's own detector reports for the file, its literal types included, where its hand-over is declared: in the template a type, interface or enum (LINT-08) | `local/type-placement` |
| 5     | A literal that a handed-over kind's rule detects for the file, such as Certifipago's route paths to `local/no-route-literal` (LIT-29) | that rule |
| 6     | Every other string and number                                        | `local/no-magic-value`                        |

Rows 1 and 2 come first because their fix is final: a colour goes to a token and copy to the
catalog, so moving their constant into a constant file first would only be refused again. For
row 3 to leave rows 1 and 2 one report, `local/constant-placement` SHALL ask this classifier and
leave a declaration whose value it gives to rows 1 or 2; that is a change to LINT-06, written as
a delta of harness/lint-rules once that spec is living (`tasks.md` T20). Rows 3 to 5 take only
what their rule's own detector reports: whatever that rule exempts or skips (a framework constant
it passes by name, a call it does not call a constant, a declaration it leaves) falls through to
the next row and, at the end, to row 6. Where a placement rule is off, its declarations fall to
row 6.

The config SHALL NOT carry the core `no-magic-numbers` rule or its `@typescript-eslint` twin: it
held them in the base rules of the apps and packages alone, and `local/no-magic-value` now judges
every number of their `src/`. The core rule also judged the 14 TypeScript files of theirs outside
`src/` (the web app's `instrumentation.ts`, `next.config.ts`, `next-sentry.config.ts` and three
`sentry.*.config.ts`, and eight `vitest.config.ts`), which hold no refused number at `7aced60e`;
no number rule judges them after this change, and the follow-up change of C2 brings the family
to every code file of an app or package outside `src/`, those 14 included. No number rule runs
on the root tooling and `e2e/` today, as none ran there before this change (open question C3,
decided): the same follow-up judges those numbers too (§ Decided questions of the proposal). The
config SHALL NOT
carry the `no-restricted-syntax` selector of numbers in JSX expression containers or
`local/no-inline-tailwind-classname`, and `scripts/verify-maps.mjs` SHALL NOT carry checks (B) and
(C), whose scan is the same `src` globs.

**Evidence:** `eslint-local-rules/literal.detect.mjs:525-551`, `eslint-local-rules/constant-placement.rule.mjs:31-55`, `eslint-local-rules/type-placement.rule.mjs:16-19`, `eslint.rules.mjs:45-46`

#### Scenario: one literal, one report

- **GIVEN** a `ui` component holding a value of every kind of LIT-01, LIT-02, LIT-13 and LIT-14,
  a module-scope `const RETRY = 3`, `const BRAND = '#fff'` and `const SUBMIT_LABEL = 'Save'`, and an
  `interface` with a literal type, in a file where both placement rules are on
- **WHEN** the repository's config lints it
- **THEN** each literal or declaration has exactly one report, by the owner the table names:
  `BRAND` by `local/style-token-values` and `SUBMIT_LABEL` by `local/no-ui-literal` alone
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "every literal is reported by one rule only"

#### Scenario: the numbers of an app and of the root tooling

- **GIVEN** the repository's config, an app component and `scripts/sample.mjs`, each holding
  `setTimeout(run, 800)`
- **WHEN** each is linted
- **THEN** the component is reported by `local/no-magic-value` alone, and the script by no number
  rule, the gap the follow-up change closes
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "an app's number is the family's, and the root tooling waits for its own change"

#### Scenario: the retired checks

- **GIVEN** the local plugin and a tree whose component holds `'#ff0000'` and
  `setTimeout(run, 800)`
- **WHEN** its rules are listed and `verify:maps` runs over the tree with `--root`
- **THEN** neither the JSX number selector nor `no-inline-tailwind-classname` is configured, and
  `verify:maps` reports neither literal
- **Test:** `scripts/verify-maps.test.mjs` › "leaves numbers and colours to the literal rules"

### Requirement: LIT-21 — The report measures a backlog with the rules' own classifier

`pnpm report:literals` SHALL print, for the non-test source of every app and package, each kind
of LIT-01, LIT-02, LIT-13 and LIT-14 with its count, its files and its destination, the values
two or more owners of one app or package repeat, and, per rule a hand-over names (LIT-29), the
literals handed to it, since every rule turns on only at zero. It SHALL classify with the classifier
the rules use, write nothing and exit 0 whatever it finds: the rules are the gate. The hand-overs
are the repository config's own, the blocks of its `eslint.config.mjs` that carry one, each over
its own files; a literal is handed to the rule whose detector holds it.

**Evidence:** `scripts/report-literals.mjs:207-252`, `scripts/report-literals.mjs:95-122`, `scripts/report-literals.mjs:162-185`, `scripts/report-literals.mjs:149-157`, `scripts/report-literals.mjs:281-290`

#### Scenario: a planted literal of every kind

- **GIVEN** a tree whose app source holds one literal of every kind and one of every allowed
  context
- **WHEN** the report runs over it with `--root`
- **THEN** each kind is counted once, under its destination
- **Test:** `scripts/report-literals.test.mjs` › "counts a planted literal of every kind under its destination"

#### Scenario: the report and the rules agree

- **GIVEN** the same tree
- **WHEN** the report runs and ESLint lints it with the repository's config
- **THEN** the report's refused literals are exactly the rules' reports, by file and line
- **Test:** `scripts/report-literals.test.mjs` › "counts as refused exactly what the rules report"

#### Scenario: a hand-over's literals

- **GIVEN** the same tree with a helper holding `export const PAGE_LIMIT = 50` and
  `type SizeType = 'sm' | 'md'`, and the repository config's hand-over blocks
- **WHEN** the report runs with them, and again with none
- **THEN** the first counts `50` under `local/constant-placement` and both members under
  `local/type-placement`, none of them refused; the second hands nothing and refuses all three
- **Test:** `scripts/report-literals.test.mjs` › "counts the literals each hand-over gives its rule, apart from the refused"

### Requirement: LIT-22 — Every finding names its fix, resolved from the contracts

Each report of the family SHALL name the literal's kind and where it goes, resolved from the
repository's contracts, never from text the classifier holds:

- `local/no-magic-value`, for a file of an app: the home `.agents/contracts/literals.json` gives
  the kind, when it gives one; else the owner the layer contract gives the file: its block's
  folder, a block child's folder, its own folder when its layer allows a constant file, or the
  layer that holds constants only when it does not; a value two or more blocks of one app use goes
  to that layer too; a literal type goes to the sibling type file, and a value found in a type file
  to a constant file like any other value; a class string or a style value goes to a style file.
  The file is read from the folders' listings on disk, never by an existence check, which ignores
  letter case on Windows and not on Linux, and is spelled as on disk: (1) the file of its kind
  beside the literal's file under that file's own name (`constantFileFor`'s, or `<name>.style.ts`),
  letter case aside; else (2) the one of the owner folder under that name; else (3), only in a
  block's or a block child's folder, its one file of that kind; else (4) the name of (1) in the
  owner folder. Every message of `local/no-magic-value` names the file so resolved;
- `local/no-magic-value`, for a file of a package, which no layer contract describes: the constant
  file named after the file, beside it (`<name>.constant.ts`, or `<name>.constant.mjs` beside a
  plain `.mjs` module); a literal type goes to `<name>.type.ts`. Both names come from the functions
  harness/lint-rules already exports, `constantFileFor` (LINT-06) and `typeFileFor` (LINT-08), so
  no second spelling of either exists;
- `local/style-token-values`: the token to read, or that a token is added to the token source the
  literals contract names when none carries the value. A colour token is a member of a
  module-scope const named `<GROUP>_COLORS` in the token source's hand-written files, read by
  syntax, never by running the source; a value another const only repeats (a shadow's colour, a
  generated theme variable) is none. An exported group is theme-invariant and its token is named
  by its path (`SHARED_COLORS.accent`, `BRAND_COLORS.google.blue`); an unexported group holds one
  theme's colours, the theme its name gives (`DARK_COLORS`), a key path in every theme is one
  token, and it is named by its utility (`danger`: `bg-danger`, `text-danger`) and the themes that
  hold the value, never by `COLORS`, which is one theme's. Two tokens that hold the value are both
  named. Colours compare without letter case or spaces;
- `local/no-ui-literal`: the catalog key path the text takes under its owner (LIT-15), in every
  locale, read through the translator hook the literals contract names. The owner is the block the
  file sits in, asked of the layer reader as LIT-22's constant destination is: its layer's id, its
  block, and a child that holds blocks with its block (`screens.Inbox.components.InboxRow.<name>`);
  a file no block owns, such as a route entry, is sent to the block that renders it or a shared
  root the literals contract names;
- `pnpm verify:i18n-keys`: the owner path a node moves to, the key to delete from every catalog,
  or the segment to recase. A node with no owner moves, below the owner it lacks, under the block
  each file that names it sits in (`catalogOwnerOf`, the owner `local/no-ui-literal` names); when
  two or more blocks name it, under each of them or a shared root for text they share; for a file
  no block owns, under the block that renders it or a shared root; and when no file names it, it
  is deleted. A wrongly cased key is named recased whole, each wrong segment in the casing its
  place takes.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a magic value

- **GIVEN** `status === 'active'` in `apps/web/src/services/Items/Items.adapter.ts`
- **WHEN** the file is linted
- **THEN** the message names `apps/web/src/services/Items/items.constant.ts`
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a magic-value report names the owner the layer contract gives"

#### Scenario: the key path of a copy literal

- **GIVEN** `<h2>Inbox</h2>` in a ui block, in a screen's own block and in a route entry
- **WHEN** each is linted
- **THEN** the messages name `ui.Sample.<name>`, `screens.ItemsDashboard.components.ItemCard.<name>`,
  and, for the route entry, the block that renders it or a shared root (`brand`, `helper`)
- **Test:** `eslint-local-rules/literal.cases.mjs` › "names the key path of the ui block that owns the copy"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "names the key path of a screen's own block"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "names the block that renders a route entry, or a shared root"

#### Scenario: the token a raw colour reads

- **GIVEN** a planted token source with a shared and a brand group, two themes that spread the
  shared one, a shadow and a generated file that repeat colours, and a style file holding a shared
  colour, a brand colour, a colour one theme holds, one both hold, one two tokens hold, one none
  holds, a shared colour in lower case and a themed one with spaces
- **WHEN** each is linted
- **THEN** the messages name `SHARED_COLORS.accent`, `BRAND_COLORS.google.blue`, the `danger`
  colour in the dark theme, the `knob-on` colour in both themes, both tokens, the token source to
  add one to, and the same tokens whatever the case and the spaces; a value only the shadow or the
  generated file repeats is held by no token
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a shared colour by its exported path"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a brand colour by its exported path"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a themed colour by its utility and the one theme that holds it"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a themed colour equal in both themes once, with both themes"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names both tokens when two hold the colour"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "asks for a token when none holds the colour"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "compares colours without letter case"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "compares colours without spaces"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "judges a colour with spaces whole where a style file reads classes"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "counts no value only a shadow repeats"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "counts no value a generated file repeats"

#### Scenario: the constant file an owner already holds

- **GIVEN** a block holding `items.constant.ts` and `itemsSummary.constant.ts`, a block holding only
  `toast.constant.ts`, a route entry beside `layout.constant.ts`, a block holding none, and a hook
  beside its own `useItems.constant.ts` inside a screen holding `ItemsDashboard.constant.ts`
- **WHEN** a value of `Items.adapter.ts`, of `ToastItem.component.tsx`, of `page.tsx`, of
  `Toggle.component.tsx` and of `useItems.hook.ts` is resolved
- **THEN** they go to `items.constant.ts`, to `toast.constant.ts`, to `page.constant.ts`, to
  `Toggle.constant.ts` and to `hooks/useItems.constant.ts`
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a block with two constant files: the one under the file's name, as spelled on disk"
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a block with one constant file under another name: that one"
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a route entry beside another file's constant file: its own, named after it"
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a block with no constant file: the one named after the file"
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a file beside its own constant file: that one, before its owner's"

#### Scenario: a style value and a value of a type file

- **GIVEN** a class string in `Button.component.tsx` of a block holding `Button.style.ts`, and a
  value in `items.type.ts` of a block holding `items.constant.ts`
- **WHEN** each is resolved
- **THEN** they go to `Button.style.ts` and to `items.constant.ts`, never to the type file
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a class string or a CSS value goes to its block's style file"
- **Test:** `eslint-local-rules/literal-destination.cases.mjs` › "a value found in a type file goes to a constant file, not to the type file"

#### Scenario: every message names its file

- **GIVEN** one literal of every kind `local/no-magic-value` reports
- **WHEN** each is linted and its message rendered
- **THEN** every message names, in backticks, the file the literal goes to
- **Test:** `eslint-local-rules/literal.cases.mjs` › "every refused kind names, in its rendered message, the file it goes to"

#### Scenario: a package's value

- **GIVEN** `code === 'PGRST116'` in `packages/supabase/src/mapSupabaseError.adapter.ts`, and
  `'SIGTERM'` in `packages/tooling/src/process-tree.mjs`
- **WHEN** each file is linted
- **THEN** the messages name the constant file beside each, `mapSupabaseError.constant.ts` and
  `process-tree.constant.mjs`
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a package's value goes to the constant file beside it"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a plain module's value goes to the constant module beside it"

#### Scenario: a kind with a home

- **GIVEN** a planted `literals.json` whose `homes` give `route-path` the file
  `lib/routing/routes.constant.ts`, and `router.push('/items')` in a screen
- **WHEN** the file is linted
- **THEN** the message names that file under the screen's app
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a report names the home the literals contract gives its kind"

#### Scenario: a store's value

- **GIVEN** `status: 'idle'` in a store, whose layer allows no constant file
- **WHEN** the file is linted
- **THEN** the message names the folder of the layer that holds constants only
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a store's value goes to the contract's layer of constants"

#### Scenario: a raw colour

- **GIVEN** `'#ABCDEF'`, a colour no token holds, in a constant file
- **WHEN** the file is linted
- **THEN** the message says no colour token holds it, and to add one to the contract's token
  source, `packages/tokens/src` in the template, then read it
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "asks for a token when none holds the colour"

#### Scenario: copy

- **GIVEN** `<h2>Inbox</h2>` in a `ui/` block and in a screen's own block
- **WHEN** each file is linted
- **THEN** the messages name the key paths `ui.Sample.<name>` and
  `screens.ItemsDashboard.components.ItemCard.<name>`, and the contract's translator hook,
  `useAppTranslator` in the template
- **Test:** `eslint-local-rules/literal.cases.mjs` › "names the key path of the ui block that owns the copy"
- **Test:** `eslint-local-rules/literal.cases.mjs` › "names the key path of a screen's own block"

#### Scenario: a catalog finding

- **GIVEN** the planted catalog of LIT-15
- **WHEN** the gate runs over it with `--root`
- **THEN** the finding for `items.title` names the owner paths of the blocks that use it
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "a catalog finding names the owner path"

#### Scenario: a catalog finding's recasing

- **GIVEN** the planted catalog of LIT-17, every key named by a source file
- **WHEN** the gate runs over it with `--root`
- **THEN** the findings name `screens.ItemsDashboard.title`, `lib.routing.label` and
  `helper.retryLabel`, the keys recased
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "a casing finding names the key recased"

### Requirement: LIT-23 — A fix is offered where it cannot change meaning

The family SHALL offer a fix only where the result means what the source meant:

- `local/no-magic-value` SHALL offer an ESLint suggestion, never an autofix, of the one constant
  that holds the literal's value: it replaces the literal with that constant and adds its import,
  into the file's import of that module when it has one. It searches twice, and the first search
  that finds any decides:
  1. for a JSX prop whose element's tag resolves through its `@/` import, a renamed one included,
     to a block of the same app: only the constants that block's barrel re-exports from its
     constant files, imported from the constant file, never from the barrel;
  2. else, as one pool, the exported constants of the destination LIT-22 resolves and of every
     constant file in the folders above it, up to its app's or package's `src/`; a package's
     import is the `#src/` alias its imports map resolves back to that file.

  One match is suggested; with two or more it offers nothing, and two in a block end the search.
  A host element, a member tag (`<Kit.Item>`) and a tag imported from a package take the second
  search. It offers nothing for a literal type, for a literal no reference can stand for (an
  import's source, an enum member's value), or where the constant's name is already bound to
  something else.
- `local/style-token-values` SHALL offer a suggestion when exactly one colour token of the token
  source the literals contract names holds the same value (LIT-22) and its group is exported, so
  theme-invariant: it replaces the whole colour string with the token's path and imports its group
  from the package the token source belongs to, read from that package's `package.json`. A themed
  token gets none, even one every theme holds today, since the next change to one theme would make
  the swap change a colour.
- `local/no-ui-literal` SHALL offer none, as open question Q8 recommends: new copy needs a text in
  every locale, and a constant such as `APP_NAME` is derived from the catalog, so no syntactic
  read of a constant file learns its text.
- `pnpm i18n:move-key <from> <to>` SHALL move a key, or a node with its leaves, in every catalog
  and rewrite every reader of it, test files included: a string that names a path of the node
  the catalogs hold, a template literal's leading text inside the node, and a member chain read
  off an imported catalog, the three uses `verify:i18n-keys` counts. It SHALL plan every file
  before it writes one, and write none when `from` is in no catalog or missing from one, when
  `to` exists in a catalog or sits below one of its keys or inside `from`, when a moved leaf would
  hang from no owner or break its casing (each leaf judged as the gate judges a key, so a move
  lands under one owner path), when a template head reaches beyond the node, or when a member
  chain cannot spell the new path. A sorted catalog stays sorted, and each file keeps its line
  endings. `pnpm verify:i18n-keys` SHALL print, for an unused key, the deletion it would make from
  each catalog that holds it, and apply nothing; a finding whose fix is one move names the
  command when its target is a place the gate accepts.

**Evidence:** `eslint-local-rules/literal-suggestion.detect.mjs:258-284`, `eslint-local-rules/colour-tokens.detect.mjs:116-137`, `eslint-local-rules/no-ui-literal.rule.mjs:90-99`, `scripts/i18n-move-key.mjs:203-242`, `scripts/verify-i18n-keys.mjs:360-367`

#### Scenario: one constant holds the value

- **GIVEN** `<Button variant="primary" />` in a screen, and `BUTTON_VARIANT.PRIMARY = 'primary'`
  exported by the Button block, and a second literal whose value two constants hold
- **WHEN** the file is linted
- **THEN** the first report suggests `BUTTON_VARIANT.PRIMARY` with its import, and the second
  suggests nothing
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "suggests the one constant that holds the value, and nothing when two do"

#### Scenario: the block's public constants, from their constant file

- **GIVEN** a block whose barrel re-exports none of its constants, and a Button rendered under
  another name in a file that already imports `BUTTON_SIZE` from the Button's constant file
- **WHEN** a prop of each is linted
- **THEN** the first suggests nothing, and the second suggests `BUTTON_VARIANT.GHOST`, added to
  that import
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "searches only the constants a block's barrel re-exports"
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "resolves a renamed tag through its import, and imports from the block's constant file"

#### Scenario: the destination and the owner path

- **GIVEN** a prop of a member tag and of a package's tag in a screen whose constant file holds
  the value once, and a number in a screen's hook whose screen's constant file holds it
- **WHEN** each file is linted
- **THEN** both props suggest the screen's constant, and the number the screen's
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "a member or a package tag keeps the search of the destination"
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "searches the owner path above the destination"

#### Scenario: a name already bound

- **GIVEN** a component whose parameter is named `BUTTON_VARIANT`, rendering `<Button variant="primary" />`
- **WHEN** the file is linted
- **THEN** the report suggests nothing
- **Test:** `eslint-local-rules/literal-suggestion.cases.mjs` › "offers nothing when the constant's name is bound to something else there"

#### Scenario: one token holds the colour

- **GIVEN** raw colours that one shared or brand token holds, in a file with and without an import
  of the token package, and colours a themed token, two tokens or none holds
- **WHEN** each is linted
- **THEN** the first suggest that token with its import, added to the file's import when it has
  one, and the others suggest nothing, the themed colour both themes hold included
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "suggests the one token that holds the colour, into the import of its package"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a shared colour by its exported path"
- **Test:** `eslint-local-rules/colour-tokens.cases.mjs` › "names a themed colour equal in both themes once, with both themes"

#### Scenario: copy

- **GIVEN** `<Text>Inbox</Text>` and `<Text>App</Text>`, where the catalog's product name is `App`
- **WHEN** the file is linted
- **THEN** neither report carries a suggestion or a fix
- **Test:** `eslint-local-rules/literal.cases.mjs` › "offers no fix for copy"

#### Scenario: a key moved

- **GIVEN** a planted tree whose catalogs hold `items.title` and whose screen calls
  `t({ key: 'items.title' })`
- **WHEN** `i18n-move-key` moves it to `screens.ItemsDashboard.title`
- **THEN** every catalog holds the new path with its old value, the call names it, and the old
  path is gone
- **Test:** `scripts/i18n-move-key.test.mjs` › "moves a key in every catalog and at every literal call site"
- **Test:** `scripts/i18n-move-key.test.mjs` › "moves a node with its leaves, its template head and its catalog reader"
- **Test:** `scripts/i18n-move-key.test.mjs` › "keeps the line endings of every file it writes"

#### Scenario: a move that cannot land whole

- **GIVEN** the planted tree of the scenario above
- **WHEN** a key is moved onto a key that exists, below a key, inside itself, under no owner, into
  a wrong casing, out of a catalog that lacks it, away from a template head that reads beyond it,
  or to a path a member chain cannot spell
- **THEN** each move is refused with its reason, and every planted file keeps its bytes
- **Test:** `scripts/i18n-move-key.test.mjs` › "refuses a move onto a key that exists, and changes nothing"
- **Test:** `scripts/i18n-move-key.test.mjs` › "refuses a target no owner holds or cased against the contract, and changes nothing"
- **Test:** `scripts/i18n-move-key.test.mjs` › "refuses a key one catalog lacks, and changes nothing"
- **Test:** `scripts/i18n-move-key.test.mjs` › "refuses a move a template head reads beyond the moved node, and changes nothing"
- **Test:** `scripts/i18n-move-key.test.mjs` › "refuses a catalog reader the target cannot be read through, and changes nothing"

#### Scenario: an unused key

- **GIVEN** the planted catalog of LIT-16
- **WHEN** the gate runs over it with `--root`
- **THEN** it prints the deletion of `helper.retry` from every catalog and leaves the catalogs as
  they were
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "prints the deletion of an unused key and applies nothing"

### Requirement: LIT-24 — The scaffolding skills write code the family accepts

The golden test of the scaffolding skills that harness/lint-rules built (LINT-13,
`eslint-local-rules/scaffolds.cases.mjs`) SHALL run the rules of the family too, over the same
fences of the same nine skills (`component`, `feature`, `lib`, `mock`, `modify`, `screen`,
`service`, `store` and `test`), each placed by the path comment on its first line, and SHALL fail
on any finding of theirs. No second snippet gate exists. A skill that writes catalog keys SHALL
write them under the block's owner path, which the same test checks with the keys gate.

A skill SHALL teach an adapter that returns a date as data, never as a sentence: the view words it
through the catalog, in the reader's language. Until this change, the `feature` and `service`
skills taught an adapter that formatted the date as a fixed-locale string (`createdAtDisplay`,
`'en-US'`), copy no catalog held, in English for a reader of any language, and a second owner of
the locale `@app/i18n` already holds; the `test` skill asserted that string. They stopped: the
adapters keep `createdAt`, the `feature` row words it with `t({ key, params })` and an ICU date
argument, and the `test` skill asserts the instant (decided by the template's main session on
2026-12-26).

**Evidence:** `eslint-local-rules/scaffolds.cases.mjs:147-169`, `eslint-local-rules/scaffolds.cases.mjs:83-88`, `eslint-local-rules/scaffolds.constant.mjs:8-18`, `.claude/skills/feature/SKILL.md:404-405`, `.claude/skills/service/SKILL.md:297`

#### Scenario: a skill fence with a literal of each lint rule

- **GIVEN** a planted skill whose component fence holds `variant="primary"`, `'#ff0000'` and
  `<Text>Inbox</Text>`
- **WHEN** the golden test runs on it
- **THEN** it fails and names the skill, the fence and each of the three reports
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that breaks a literal rule fails the golden test"

#### Scenario: the nine skills

- **GIVEN** the repository's nine scaffolding skills
- **WHEN** the golden test fills and lints every TypeScript fence with the literal rules on
- **THEN** no fence has a finding of the family, and every catalog key a fence names hangs from
  the owner path of the fence's block or a shared root, as the keys gate judges it
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "every scaffolding skill fence passes the literal rules"
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "every scaffolding skill fence names its catalog keys under their owner"

#### Scenario: a skill that writes keys outside their owner

- **GIVEN** a planted screen fence of `Items` that names the key `items.title`; no skill writes a
  catalog fence, so the keys a fence names are the keys it adds
- **WHEN** the golden test runs on it
- **THEN** it fails, naming `screens.Items.title`
- **Test:** `eslint-local-rules/scaffolds.cases.mjs` › "a scaffolding fence that writes a key outside its owner fails the golden test"

### Requirement: LIT-25 — Every kind has a recipe the rules prove

Every rule of the family SHALL carry a `meta.docs.url` to its section of
`docs/literal-recipes.md`, the family's doc of recipes, one section per rule and the keys gate's
kinds in a section of their own. The doc is read when a report sends an agent there, says so in
its first lines, and is not a doc to read before writing code; `docs/code-standards.md` keeps each
rule, in §7 and §15.1, with its first wrong and right pair and one link to the doc (the owner's
decision of 2026-12-26). Each section SHALL hold, for every refused kind its rule reports, a
`❌ wrong` fence and a `✅ correct` fence, the first line of each naming the file it is linted as
and the second its recipe and kind. The recipe test that harness/lint-rules built (LINT-12,
`eslint-local-rules/hardening.cases.mjs`) SHALL hold the family's rules to that, with two checks
more than it makes for the hardening rules: each `❌ wrong` fence is reported with the kind it
names alone, and each `✅ correct` fence draws no error from any rule of the repository's whole
config at the path it names. The `arch` skill SHALL point to each section, as LINT-12 asks of
every rule. LINT-12 and the hardening rules' recipes in `docs/code-standards.md` are unchanged.
The keys gate's section SHALL hold a recipe for each of its kinds, `owner`, `unused` and `casing`:
the fences of one kind and one mark, a `.json` fence a catalog and any other a file that names
keys, which the gate judges together as one planted tree (`filesKeysContext`); the gate reports
the wrong recipe with its kind alone and the correct one with nothing, every file of a correct
recipe that names keys passes the whole config, and a failing report of the gate names the
section. The section says its status: enforced by the sequel change.

**Evidence:** `eslint-local-rules/hardening.cases.mjs:260-295`, `eslint-local-rules/key-recipes.cases.mjs:76-95`, `eslint-local-rules/index.mjs:718`, `scripts/verify-i18n-keys.mjs:478`, `docs/literal-recipes.md:705-714`

#### Scenario: a recipe that does not fail

- **GIVEN** a planted recipes doc whose `❌ wrong` fence for `route-path` holds `ROUTE.ITEMS`
- **WHEN** the recipe test runs on it
- **THEN** it fails: the wrong fence is not reported with its kind
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "a wrong recipe the literal rules do not report with its kind fails"

#### Scenario: a correct recipe another rule refuses

- **GIVEN** a planted recipes doc whose `✅ correct` fence for `number` holds a `let`
- **WHEN** the recipe test lints it with the repository's whole config
- **THEN** it fails, naming `local/no-let`
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "a correct recipe another rule of the config refuses fails"

#### Scenario: a kind with no recipe

- **GIVEN** a planted recipes doc with no fence for `storage-key`
- **WHEN** the recipe test runs on it
- **THEN** it fails and names the kind
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "a refused literal kind with no recipe fails"

#### Scenario: the recipes of the family

- **GIVEN** the rules of the family, `docs/literal-recipes.md` and the `arch` skill
- **WHEN** the recipe test reads each rule's URL, its section and the skill
- **THEN** every kind has both fences, each wrong fence is reported with its kind alone, each
  correct fence passes the whole config, and the skill links every section
- **Test:** `eslint-local-rules/hardening.cases.mjs` › "every literal rule has its recipe, and the arch skill points to it"
- **Test:** `eslint-local-rules/key-recipes.cases.mjs` › "the keys gate has its recipes, and the arch skill points to them"

#### Scenario: a key recipe the gate does not report

- **GIVEN** a planted section whose only recipe, the wrong one for `owner`, names a key its owner
  holds
- **WHEN** the recipe test runs on it
- **THEN** it fails: the wrong recipe is reported with nothing, `owner` has no correct recipe,
  `unused` has none, and the arch skill does not point to the section
- **Test:** `eslint-local-rules/key-recipes.cases.mjs` › "a wrong key recipe the keys gate does not report with its kind fails"

### Requirement: LIT-26 — One file can be checked alone

The one-file check harness/lint-rules documents (LINT-12, `pnpm exec eslint <path>` from the
repository root) SHALL report for a file exactly what linting the repository reports for it, the
family's rules included; no second command exists for them. `pnpm verify:i18n-keys --file <file>`
SHALL report only the findings of the keys that file names or the block it belongs to owns, and
`docs/code-standards.md` §15.1 SHALL name it beside LINT-12's commands.

**Evidence:** `scripts/verify-i18n-keys.mjs:172-181`, `scripts/verify-i18n-keys.mjs:188-210`, `scripts/verify-i18n-keys.mjs:461-467`, `docs/code-standards.md:920-922`

#### Scenario: a component linted alone

- **GIVEN** a fixture app's component holding one literal of each lint-owned family
- **WHEN** it is linted alone and as part of the fixture app
- **THEN** both runs report the same findings for it
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a file linted alone reports what the whole run reports for it"

#### Scenario: the keys of one file

- **GIVEN** the planted tree of LIT-15 and one of its screens
- **WHEN** the gate runs with `--file` on that screen
- **THEN** it reports the findings of that screen's keys only
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "--file reports only the keys that file names or its block owns"

### Requirement: LIT-27 — A repository names its literal paths in its literals contract

The literals contract, `literals.json` beside the layer contract in `.agents/contracts/`, SHALL
hold every repository path the family reads, and nothing else:

| Field            | What                                                              | The template's value                        |
| ---------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| `homes`          | per refused kind, the file under an app's `src/` every value of that kind goes to | `route-path`: `lib/routing/routes.constant.ts` |
| `tokenSource`    | the folder whose literals are the design tokens                   | `packages/tokens/src`                       |
| `translatorSeam` | the import prefix of the module that hands out the translator     | `@/lib/i18n/`                               |
| `translatorHook` | the name of the function a view calls for its translator, which messages name | `useAppTranslator`              |
| `catalogs`       | the folder of the translation catalogs, each a `.json` file read by name order | `packages/i18n/src/locales`        |
| `sharedKeyRoots` | the catalog roots no block owns, each with what it holds          | `helper`, `brand`                           |
| `copyLayer`      | the layer id whose `.ts` files are judged for copy defaults       | `ui`                                        |

The classifier, the keys gate and the report SHALL read it through one reader, and fail closed,
naming the file, when it is unreadable, lacks a field, or names a kind the classifier does not
have.

**Evidence:** `.agents/contracts/literals.json:3-14`, `eslint-local-rules/literals-contract.constant.mjs:18-26`, `eslint-local-rules/literals-contract.detect.mjs:77-94`, `eslint-local-rules/literals-contract.detect.mjs:97-108`, `scripts/verify-i18n-keys.mjs:96`

#### Scenario: an unknown kind

- **GIVEN** a planted literals contract whose `homes` name the kind `colour-name`
- **WHEN** the one reader reads it
- **THEN** it returns no contract and one finding naming the file and the kind
- **Test:** `eslint-local-rules/literals-contract.cases.mjs` › "fails closed on a literals contract that names an unknown kind"

#### Scenario: a contract that lacks a field, holds an unknown one or has a wrong shape

- **GIVEN** planted contracts with no `tokenSource`, with a field `exempt`, and with `homes` an
  array and `translatorSeam` empty
- **WHEN** the one reader reads each
- **THEN** each returns no contract, and one finding per fault naming the file and the field
- **Test:** `eslint-local-rules/literals-contract.cases.mjs` › "fails closed on a literals contract that lacks a field"
- **Test:** `eslint-local-rules/literals-contract.cases.mjs` › "fails closed on a field the literals contract does not know"
- **Test:** `eslint-local-rules/literals-contract.cases.mjs` › "fails closed on a field of the wrong shape"

#### Scenario: a rule over an unreadable contract

- **GIVEN** a planted tree whose literals contract names an unknown kind
- **WHEN** a rule of the family lints one of its files
- **THEN** it reports one finding, naming the file and the fault, and judges nothing else
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a rule over a contract that fails reports the fault and judges nothing else"

#### Scenario: another repository's paths

- **GIVEN** a planted tree whose literals contract names `packages/design/src` as its token source
  and `@/i18n/` as its translator seam
- **WHEN** a raw colour under `packages/design/src` and under `packages/tokens/src`, and
  `t({ key: 'helper.cancel' })` from a translator of `@/i18n/` and of `@/lib/i18n/`, are linted
- **THEN** the colour and the key the contract's paths name are not reported; under the
  template's paths, which this contract does not name, the colour is reported by
  `local/style-token-values` and the key by `local/no-magic-value`
- **Test:** `eslint-local-rules/literal.cases.mjs` › "reads the token source and the translator seam from the literals contract"

### Requirement: LIT-28 — The family asks the layer contract a fixed set of questions

The classifier and the report SHALL learn a repository's layout only by asking its layer
contract's reader (`layoutFor`, over `eslint-local-rules/architecture.detect.mjs`) these
questions, which an adopting repository answers for its own schema:

| Question                                                                  | Used by         |
| ------------------------------------------------------------------------- | --------------- |
| the layer, block and child block a file of an app's `src/` sits in        | LIT-22, LIT-26  |
| whether a layer allows a constant file                                    | LIT-22          |
| the layer that holds constants only, among those a layer may import       | LIT-22          |
| the folder of a layer named by id                                         | LIT-14          |

The keys gate reads the same contract through the same module (`readArchitecture`, `layerOf`,
`matchesCasing`): the layers that hold blocks, with each one's block casing and children, and the
blocks of each across every app (LIT-15, LIT-17). The framework's route files and root files are
no question of the reader: they are the files LINT-06's framework list names (LIT-09).

**Evidence:** `eslint-local-rules/literals-root.detect.mjs:55-74`, `eslint-local-rules/literal-destination.detect.mjs:54-67`, `scripts/verify-i18n-keys.mjs:113-144`, `scripts/verify-i18n-keys.mjs:191-196`

#### Scenario: a reader that answers only these

- **GIVEN** a planted reader that answers these questions for a contract of another schema, and
  throws on any other
- **WHEN** the classifier and the keys gate run over a planted tree with it
- **THEN** they report what they report with the template's reader, and nothing throws
- **Test:** `eslint-local-rules/literal.cases.mjs` › "runs on a reader that answers only the questions of the family"

### Requirement: LIT-29 — A rule takes over only what its own detector reports, where it is on

A rule outside the family takes over a declaration (a module-scope constant, a type declaration)
or a kind of literal (such as a route path) only in a file where the config turns it on, and only
what that rule itself reports there. The config block that turns such a rule on SHALL say so in
its shared settings, `settings.literals.handOver`, over the same files: the rule, and its
detector, the exported function the rule itself calls to find what it reports. In the template
that is the one detector `tasks.md` T20 exports from the module of `local/constant-placement`,
which today composes `classifyModule`, `isConstantFile`, `isTestFile` and `isFrameworkName`
inline, and the rule then calls; elsewhere, a route rule's detector, which matches a value and
reads a template literal's first quasi as the rule does. The classifier
SHALL call that same detector for the file and leave to the rule exactly the declarations and
literals it returns. A literal the detector does not return, because the rule exempts or skips it,
SHALL fall through to the family. In a file no entry covers, nothing is handed over. Handing over
moves ownership; it exempts nothing (LIT-18).

Every config block that turns on a rule a hand-over entry names SHALL carry an entry for that
rule over the same files, and every entry SHALL name a detector its rule exports. A case of the
config's own cases checks both over the config built for the repository.

**Evidence:** `eslint-local-rules/literal.detect.mjs:525`, `eslint-local-rules/no-magic-value.rule.mjs:37-43`, `eslint-local-rules/constant-placement.rule.mjs:45-55`, `eslint-local-rules/hand-over.detect.mjs:24-35`, `eslint.rules.mjs:61-64`

#### Scenario: a placement rule on in some files only

- **GIVEN** a config that turns `local/constant-placement` on, with its hand-over entry, for
  `src/screens/**` only, and `const PREFIX = 'ph_'` at module scope in a screen and in a helper
- **WHEN** both files are linted
- **THEN** the screen's constant is reported by `local/constant-placement` alone, and the helper's
  literal by `local/no-magic-value`
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "hands a declaration over only where its placement rule is on"

#### Scenario: what the placement rule exempts falls through

- **GIVEN** placement on with its hand-over for a route file that holds
  `export const metadata = { title: 'Items' }`, and a helper that holds `const x = fn({ value: 'a' })`, where
  the rule's detector passes `metadata` by name and does not call a call's result a constant
- **WHEN** both files are linted
- **THEN** `'Items'` and `'a'` are each reported once, by the family (LIT-09), and nothing by the
  placement rule
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a declaration the placement detector exempts falls through to the family"

#### Scenario: a route rule's own detector

- **GIVEN** a hand-over entry that gives a planted route rule's detector, which matches `/items`
  by the app's route tree, reads a template literal's first quasi, and exempts a `*_ROUTE_PREFIX`
  declaration; and `router.push('/items')`, `{ href: '/items' }`, `` `/items/${id}` ``,
  `'/api/health'` and `const ITEMS_ROUTE_PREFIX = '/items'` in a component
- **WHEN** the planted rule and `local/no-magic-value` lint it
- **THEN** the first three are reported by the route rule alone, and `'/api/health'` and the
  prefix by `local/no-magic-value` alone
- **Test:** `eslint-local-rules/literal.cases.mjs` › "hands over exactly what the owner's own detector reports, and nothing it exempts"

#### Scenario: a block that turns an owner on with no hand-over

- **GIVEN** a planted config with one block that turns `local/constant-placement` on with its
  entry, and a second block that turns it on for other files without one
- **WHEN** the hand-over case runs over it
- **THEN** it fails and names the second block, and over the repository's own config it passes
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "every block that turns an owner rule on carries its hand-over entry"
