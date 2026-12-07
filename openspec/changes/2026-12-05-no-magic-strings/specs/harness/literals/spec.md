# Delta: harness/literals

> **Change:** `2026-12-05-no-magic-strings`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`LIT`, governing `eslint-local-rules/literal.detect.mjs`, `scripts/report-literals.mjs`,
`scripts/verify-i18n-keys.mjs`, `scripts/i18n-move-key.mjs` and `scripts/verify-snippets.mjs`,
and derived from `docs/code-standards.md` §7 and §15.1. Its row joins the table of
`openspec/README.md` § 2.1. It is apart from harness/lint-rules on purpose: that spec holds the
lint hardening of the same wave, and this one the literal family.

Its purpose: every literal value of the source lives where its kind belongs, and an agent that
writes one elsewhere is told where, in the report itself. The family has four members, one rule
each, over one classifier that gives every literal exactly one kind:

| Member                     | Kinds                                    | Owner rule                    |
| -------------------------- | ---------------------------------------- | ----------------------------- |
| No magic values            | strings and numbers outside their owner | `local/no-magic-value`        |
| No magic values (visual)   | a raw colour                             | `local/style-token-values`    |
| No literal UI strings      | user-facing copy                         | `local/no-ui-literal`         |
| Translation keys mirror their owner | a catalog node, leaf or key     | `pnpm verify:i18n-keys`       |

Every lint case below lints a source under the path it stands for, as the other cases files of
`eslint-local-rules/` do. A scenario whose title starts "refuses" expects one report, by the rule
the table names for that kind, and the report names the kind and its fix (LIT-23).

## ADDED Requirements

### Requirement: LIT-01 — A string outside the allowed contexts fails lint

`local/no-magic-value` SHALL report, at `error`, every string literal, every template literal
whose text parts are not all empty, and every JSX text child that is not blank and is not copy
(LIT-14), in the non-test source of an app or a package, that sits in none of the contexts
LIT-03 to LIT-12 allow and is not a raw colour (LIT-13).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a JSX prop value

- **GIVEN** `<Button variant="primary" />` in a component of a screen of the web app
- **WHEN** the file is linted
- **THEN** the value is reported as a JSX prop
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal JSX prop value"

#### Scenario: a class string outside a style file

- **GIVEN** `className="flex-none"` in a component, and `cn('px-2', x)` in a hook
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

- **GIVEN** `router.push('/items')`, `storage.getItem('app.theme')`,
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
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a template literal with text, and passes one made only of substitutions"

#### Scenario: a string const outside a constant file

- **GIVEN** `const PREFIX = 'ph_'` at the top of a `*.helper.ts`
- **WHEN** the file is linted
- **THEN** the literal is reported, and the same line in the sibling `*.constant.ts` is not
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a string const outside a constant file"

#### Scenario: a literal type outside a type file

- **GIVEN** `useState<'idle' | 'busy'>()` in a hook, and `status: 'loading' | 'ready'` in a store
- **WHEN** each file is linted
- **THEN** each literal type is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a literal type outside a type file"

#### Scenario: a runtime value in a type file

- **GIVEN** `export const ConsentStatusEnum = { GRANTED: 'granted' } as const` in a `*.type.ts`
- **WHEN** the file is linted
- **THEN** the value is reported: a type file holds types only (code-standards §3.1)
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a runtime value in a type file"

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
an app or a package that sits in none of the contexts LIT-03 to LIT-08 allow, object property
values and `const` initializers included. Outside a JSX expression container it SHALL NOT report
`-1`, `0`, `1` or `2`, an array index, or the index of an indexed access type. Inside a JSX
expression container it SHALL report every number. It follows the recommendation of open
question Q7.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an object value and a const outside a constant file

- **GIVEN** `{ opacity: 0.7 }` in a component and `const STALE_TIME_MS = 30_000` in a helper
- **WHEN** each file is linted
- **THEN** both numbers are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a number as an object value or a const outside a constant file"

#### Scenario: a number in a JSX expression container

- **GIVEN** `<Icon size={28} />` and `<Divider inset={0} />` in a component
- **WHEN** the file is linted
- **THEN** both numbers are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses every number in a JSX expression container"

#### Scenario: the numbers that pass

- **GIVEN** `items[3]`, `list.at(-1)`, `count + 1` and `type Second = Pair[1]` in a helper
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes -1 to 2, an array index and a type index"

### Requirement: LIT-03 — Import and export specifiers pass

`local/no-magic-value` SHALL NOT report the specifier of an `import`, an `export … from`, an
`import()`, a `require()`, a `vi.mock` or `vi.importActual`, an `import('…')` type, or a
`declare module`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: every module specifier

- **GIVEN** one of each in a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes every module specifier"

### Requirement: LIT-04 — A value inside a constant file passes

`local/no-magic-value` SHALL NOT report a string or a number in a file named `*.constant.ts`,
`*.constant.tsx`, `*.constant.mts` or `*.constant.mjs`. A raw colour there stays refused by
LIT-13, and copy in a `ui/` constant file by LIT-14.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a constant file

- **GIVEN** `export const BUTTON_VARIANT = { PRIMARY: 'primary' } as const` and
  `export const TOAST_DURATION_MS = 4_000` in a `*.constant.ts`
- **WHEN** the file is linted
- **THEN** `local/no-magic-value` reports nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a value inside a constant file"

### Requirement: LIT-05 — A literal type inside a type file passes

`local/no-magic-value` SHALL NOT report a string or number literal in a type position of a file
named `*.type.ts` or `*.type.mts`: a union, a property's type, a `Pick` or `Omit` key, a template
literal type.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a type file

- **GIVEN** `export type StatusType = 'active' | 'archived'`, `Pick<IItem, 'title'>` and
  `type PageSizeType = 10 | 20` in a `*.type.ts`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a literal type inside a type file"

### Requirement: LIT-06 — A value inside a style file passes

`local/no-magic-value` SHALL NOT report a string or a number in a file named `*.style.ts` or
`*.style.tsx`, or in `packages/tokens/src`. What a style file holds is judged by the styling rules.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a style file

- **GIVEN** `export const ROOT = 'flex items-center gap-2'` and `{ opacity: 0.7 }` in a
  `*.style.ts`
- **WHEN** the file is linted
- **THEN** `local/no-magic-value` reports nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a value inside a style file"

### Requirement: LIT-07 — A typed translation key passes

`local/no-magic-value` SHALL NOT report the first argument of a call to `t` when `t` is bound by
destructuring, or reached as a member, of the value a function imported from the app's i18n seam
(`@/lib/i18n/…`) returns. The compiler holds that argument to `TranslationKeyType`. It SHALL
report the same call when `t` comes from anywhere else.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the seam's translator

- **GIVEN** `const { t } = useAppTranslator()`, imported from `@/lib/i18n/useAppTranslator.hook`,
  and `t('helper.cancel')`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a key given to the t of the i18n seam's translator"

#### Scenario: another function named t

- **GIVEN** `const t = (key) => key` declared in the file, and `t('helper.cancel')`
- **WHEN** the file is linted
- **THEN** the key is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a key given to a t that is not the seam's translator"

### Requirement: LIT-08 — A test is not judged

No rule of the family SHALL apply to a file named `*.test.*` or `*.spec.*`, or to a file under
`__tests__/`, `__mocks__/` or `src/test/`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a test file

- **GIVEN** `expect(screen.getByText('Inbox'))`, `'#ff0000'` and `{ retries: 3 }` in
  `__tests__/Inbox.component.test.tsx` of an app
- **WHEN** the repository's config lints it
- **THEN** no rule of the family reports anything
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a test file is not judged by the literal rules"

### Requirement: LIT-09 — A literal the language or the framework forces passes

`local/no-magic-value` SHALL NOT report a directive prologue (`'use client'`), an operand of a
comparison with a `typeof` expression, or the initializer of an exported route segment config
(`config`, `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`, `runtime`, `preferredRegion`,
`maxDuration`) in a file of an app's `src/app/` or its `src/middleware.ts`. It follows the
recommendation of open question Q5.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a directive

- **GIVEN** `'use client'` as the first statement of a component
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a directive prologue"

#### Scenario: a typeof comparison

- **GIVEN** `typeof value === 'string'` in a helper
- **WHEN** the file is linted
- **THEN** nothing is reported, and `value === 'string'` is
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the operand of a typeof comparison only"

#### Scenario: a route segment export

- **GIVEN** `export const config = { matcher: ['/((?!_next).*)'] }` in `apps/web/src/middleware.ts`,
  and the same export in a helper of the app's routing seam
- **WHEN** each file is linted
- **THEN** the first passes and the second is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a Next.js route segment export in a route file only"

### Requirement: LIT-10 — The closed accessibility vocabulary passes

`local/no-magic-value` SHALL NOT report the literal value of a `role` or `accessibilityRole`
attribute, or of an `aria-*` attribute whose WAI-ARIA value type, as `aria-query` lists it, is a
token, a token list, a boolean or a tristate. A free-text attribute (`aria-label`,
`aria-valuetext`, `aria-roledescription`, `aria-placeholder`) is copy, judged by LIT-14. It
follows the recommendation of open question Q1.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a role and a token attribute

- **GIVEN** `<div aria-live="polite" role="status" />` and `<Pressable accessibilityRole="button" />`
- **WHEN** the file is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes a role and a token aria attribute"

### Requirement: LIT-11 — The type of an intrinsic button or input passes

`local/no-magic-value` SHALL NOT report the literal `type` of an intrinsic `<button>` or
`<input>` element, and SHALL report a literal `type` given to a component. It follows the
recommendation of open question Q2.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an intrinsic element and a component

- **GIVEN** `<button type="button" />` and `<Button type="submit" />`
- **WHEN** the file is linted
- **THEN** the first passes and the second is reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the type of an intrinsic button or input only"

### Requirement: LIT-12 — The empty string passes

`local/no-magic-value` SHALL NOT report the empty string `''`, and SHALL report a string made only
of whitespace or separators, a template literal's text included. It follows the recommendation of
open question Q6.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an empty and a blank string

- **GIVEN** `text.replace(PATTERN, '')`, `{' '}` and `` `${a} ${b}` `` in a component
- **WHEN** the file is linted
- **THEN** `''` passes and the other two are reported
- **Test:** `eslint-local-rules/literal.cases.mjs` › "passes the empty string and refuses a blank or a separator"

### Requirement: LIT-13 — A raw colour lives only in the tokens

`local/style-token-values` SHALL report, at `error`, a string that is a hex colour or a colour
function (`rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`)
in every non-test source file of an app or a package outside `packages/tokens/src`: views and
style files as today, and constant files, helpers, hooks and package modules too.

**Evidence:** written at apply time, when the code exists.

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

### Requirement: LIT-14 — User-facing copy comes from the catalogs

`local/no-ui-literal` SHALL report, at `error`, in `apps/*/src/**/*.tsx` and in the `.ts` files
of `apps/*/src/components/ui/`, except tests and `*.style.ts`, a value that holds a word of two
or more letters and is:

- a JSX text child, or a string child of a JSX expression container;
- the literal value of `accessibilityHint`, `accessibilityLabel`, `alt`, `aria-description`,
  `aria-label`, `aria-placeholder`, `aria-roledescription`, `aria-valuetext`, `label`,
  `placeholder` or `title`;
- in a `ui/` file, a default parameter, object property or variable whose name ends in `label`,
  `title`, `message`, `text`, `placeholder`, `hint`, `description`, `heading` or `caption`, when
  the value reads as copy (it starts with a capital and a lowercase letter, holds whitespace, or
  holds a non-ASCII character).

These are the semantics of Certifipago's `local/no-ui-literal`. The rule SHALL exempt no value: a
language's own name and the brand come from `packages/i18n`.

**Evidence:** written at apply time, when the code exists.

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
- **Test:** `eslint-local-rules/literal.cases.mjs` › "refuses a copy default and a copy constant in a ui block"

#### Scenario: a language name

- **GIVEN** `<Text>Español</Text>` in a component
- **WHEN** the file is linted
- **THEN** it is reported: the name comes from the i18n package's constant
- **Test:** `eslint-local-rules/literal.cases.mjs` › "exempts no copy value, a language's own name included"

### Requirement: LIT-15 — Every catalog node hangs from the block that owns it

`pnpm verify:i18n-keys` SHALL fail on a catalog of `packages/i18n/src/locales/` holding a node
whose root is not `screen`, `domain`, `helper` or `brand`; a `screen.<Screen>` whose screen is not
a folder under `src/screens/` of an app; a `screen.components.<Component>` whose component is not
a block under `src/components/` of an app, `ui/`, `templates/` and screen-local `components/`
included; or a `domain.<Domain>` whose domain is not a folder under `src/services/` of an app.
It follows the recommendation of open question Q9 for when it joins `pnpm validate`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a node with no owner

- **GIVEN** a planted tree whose catalog holds `items.title`, `screen.Gone.title` and
  `domain.Auth.error.rateLimited`, and whose app has `src/services/Auth/` and no screen `Gone`
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports the first two, each with the owner it lacks, and exits 1
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses a node whose root or block does not exist"

### Requirement: LIT-16 — No catalog key is unused

`pnpm verify:i18n-keys` SHALL fail on a catalog leaf whose full path no non-test source file of
an app or a package names as a string literal, and that no template literal's leading text is a
prefix of.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an unused and a dynamic key

- **GIVEN** a planted catalog with `helper.retry`, used nowhere, and `screen.ItemsDashboard.status.active`,
  reached by `` t(`screen.ItemsDashboard.status.${status}`) ``
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports `helper.retry` only
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses an unused key and passes one a template literal reaches"

### Requirement: LIT-17 — A catalog's casing follows from its owners

`pnpm verify:i18n-keys` SHALL fail on a segment that breaks the casing: the block segment of a
`screen`, `screen.components` or `domain` node is PascalCase, the block's own name; every other
segment is camelCase, except a numeric index (`byCode.404`) and a snake_case enum value copied
from the database (`status.past_due`).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a wrongly cased segment

- **GIVEN** a planted catalog with `screen.itemsDashboard.title` and `helper.Retry-Label`
- **WHEN** the gate runs over it with `--root`
- **THEN** it reports both, and passes `helper.error.byCode.404`
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "refuses a wrongly cased segment and passes the two exceptions"

### Requirement: LIT-18 — No allowlist

The rules of the family SHALL take no option and read no file of exempted values or paths:
every pass is a syntactic context written in the classifier and proven by its cases. Whether a
disable comment silences them is harness/lint-rules' to decide, not this spec's.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the schemas

- **GIVEN** the local plugin
- **WHEN** the `meta.schema` of `no-magic-value` and `no-ui-literal` is read
- **THEN** each accepts no option
- **Test:** `eslint-local-rules/literal.cases.mjs` › "the literal rules take no option"

### Requirement: LIT-19 — Every app and package is judged by pattern

The ESLint config SHALL wire `local/no-magic-value` and `local/style-token-values` over
`apps/*/src/**` and `packages/*/src/**`, and `local/no-ui-literal` over `apps/*/src/**`, for
`ts`, `tsx`, `mts`, `mjs`, `js` and `jsx` files, with no app or package named, so one added later
is judged with no config change (code-standards §24).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a new app and a new package

- **GIVEN** the fixture app and the fixture package under `eslint-local-rules/__fixtures__/`,
  each with a module that holds `variant="primary"`, `'#ff0000'` and, in the app,
  `<Text>Inbox</Text>`
- **WHEN** the config built for that folder lints them
- **THEN** each literal is reported by the rule that owns its kind
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app and a new package inherit the literal rules"

### Requirement: LIT-20 — Each literal family has one owner

The classifier SHALL give every literal one kind, and each kind SHALL be reported by one rule
only. The config SHALL NOT carry the core `no-magic-numbers` rule, its `@typescript-eslint`
twin, the `no-restricted-syntax` selector of numbers in JSX expression containers, or
`local/no-inline-tailwind-classname`. `scripts/verify-maps.mjs` SHALL NOT carry checks (B) and
(C), the number and colour audits.

**Evidence:** written at apply time, when the code exists.

#### Scenario: one literal, one report

- **GIVEN** a component holding a value of every kind of LIT-01, LIT-02, LIT-13 and LIT-14
- **WHEN** the repository's config lints it
- **THEN** each literal has exactly one report
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "every literal is reported by one rule only"

#### Scenario: the retired checks

- **GIVEN** the repository's config, the local plugin and a tree whose component holds
  `'#ff0000'` and `setTimeout(run, 800)`
- **WHEN** the config's rules are listed and `verify:maps` runs over the tree with `--root`
- **THEN** none of the four retired rules is configured, and `verify:maps` reports neither literal
- **Test:** `scripts/verify-maps.test.mjs` › "leaves numbers and colours to the literal rules"

### Requirement: LIT-21 — The report measures a backlog with the rules' own classifier

`pnpm report:literals` SHALL print, for the non-test source of every app and package, each kind
of LIT-01, LIT-02, LIT-13 and LIT-14 with its count, its files and its destination, and the
values two or more owners of one app or package repeat. It SHALL classify with the classifier
the rules use, write nothing and exit 0 whatever it finds: the rules are the gate.

**Evidence:** written at apply time, when the code exists.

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

### Requirement: LIT-22 — Every finding names its fix

Each report of the family SHALL name the literal's kind and where it goes:

- `local/no-magic-value`: the owner's constant file by its path (the block's, the domain's, the
  seam's, `src/constants/` for two or more screens, or the package's), or the sibling type file
  for a literal type;
- `local/style-token-values`: the token to read, or that a token is added to `packages/tokens`
  when none carries the value;
- `local/no-ui-literal`: the catalog key path the text takes under its owner (LIT-15), in every
  locale, read through `useAppTranslator`;
- `pnpm verify:i18n-keys`: the owner path a node moves to, the key to delete from every catalog,
  or the segment to recase.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a magic value

- **GIVEN** `status === 'active'` in `apps/web/src/services/Items/Items.adapter.ts`
- **WHEN** the file is linted
- **THEN** the message names `apps/web/src/services/Items/items.constant.ts`
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a magic-value report names the owner's constant file"

#### Scenario: a raw colour

- **GIVEN** `'#4285F4'` in a constant file
- **WHEN** the file is linted
- **THEN** the message says to read a colour token, and to add one to `packages/tokens` when none
  carries the value
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a raw-colour report names the tokens"

#### Scenario: copy

- **GIVEN** `<Text>Inbox</Text>` in `apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx`
- **WHEN** the file is linted
- **THEN** the message names the key path `screen.ItemsDashboard.<key>` and `useAppTranslator`
- **Test:** `eslint-local-rules/literal.cases.mjs` › "a copy report names the owner's key path"

#### Scenario: a catalog finding

- **GIVEN** the planted catalog of LIT-15
- **WHEN** the gate runs over it with `--root`
- **THEN** the finding for `items.title` names the owner paths of the blocks that use it
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "a catalog finding names the owner path"

### Requirement: LIT-23 — A fix is offered where it cannot change meaning

The family SHALL offer a fix only where the result means what the source meant:

- `local/no-magic-value` SHALL offer an ESLint suggestion, never an autofix, when exactly one
  exported constant of the owner path (the block's constant files, its ancestors' up to `src/`,
  `src/constants/`, or the package's) holds the same value: it replaces the literal with that
  constant and adds its import. With none, or with two or more, it offers nothing.
- `local/style-token-values` SHALL offer a suggestion when exactly one colour token of
  `packages/tokens` holds the same value.
- `local/no-ui-literal` SHALL offer none, as open question Q8 recommends.
- `pnpm i18n:move-key <from> <to>` SHALL move a key, or a node with its leaves, in every catalog
  and rewrite every literal that names it; `pnpm verify:i18n-keys` SHALL print, for an unused
  key, the deletion it would make, and apply nothing.

**Evidence:** written at apply time, when the code exists.

#### Scenario: one constant holds the value

- **GIVEN** `<Button variant="primary" />` in a screen, and `BUTTON_VARIANT.PRIMARY = 'primary'`
  exported by the Button block, and a second literal whose value two constants hold
- **WHEN** the file is linted
- **THEN** the first report suggests `BUTTON_VARIANT.PRIMARY` with its import, and the second
  suggests nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "suggests the one constant that holds the value, and nothing when two do"

#### Scenario: one token holds the colour

- **GIVEN** a raw colour that exactly one colour token holds, and one no token holds
- **WHEN** the file is linted
- **THEN** the first report suggests that token and the second suggests nothing
- **Test:** `eslint-local-rules/literal.cases.mjs` › "suggests the one token that holds the colour"

#### Scenario: copy

- **GIVEN** `<Text>Inbox</Text>` in a component
- **WHEN** the file is linted
- **THEN** the report carries no suggestion and no fix
- **Test:** `eslint-local-rules/literal.cases.mjs` › "offers no fix for copy"

#### Scenario: a key moved

- **GIVEN** a planted tree whose catalogs hold `items.title` and whose screen calls
  `t('items.title')`
- **WHEN** `i18n-move-key` moves it to `screen.ItemsDashboard.title`
- **THEN** every catalog holds the new path with its old value, the call names it, and the old
  path is gone
- **Test:** `scripts/i18n-move-key.test.mjs` › "moves a key in every catalog and at every literal call site"

#### Scenario: an unused key

- **GIVEN** the planted catalog of LIT-16
- **WHEN** the gate runs over it with `--root`
- **THEN** it prints the deletion of `helper.retry` from every catalog and leaves the catalogs as
  they were
- **Test:** `scripts/verify-i18n-keys.test.mjs` › "prints the deletion of an unused key and applies nothing"

### Requirement: LIT-24 — The scaffolding skills write code the family accepts

`pnpm verify:snippets` SHALL lint every TypeScript code block of the `component`, `screen`,
`service`, `feature`, `store`, `lib`, `modify` and `test` skills that follows a heading naming a
file, with its placeholders filled and at that file's path in a fixture app, and SHALL fail when
any rule of the family reports it. A block whose first line starts `// WRONG` is skipped. A skill
that writes catalog keys SHALL write them under the block's owner path, which the same command
checks with the keys gate.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a skill snippet with a literal of each lint rule

- **GIVEN** a planted skill whose component snippet holds `variant="primary"`, `'#ff0000'` and
  `<Text>Inbox</Text>`
- **WHEN** `verify:snippets` runs over it with `--root`
- **THEN** it fails and names the skill, the file and each of the three reports
- **Test:** `scripts/verify-snippets.test.mjs` › "fails a skill snippet a literal rule reports"

#### Scenario: the eight skills

- **GIVEN** the repository's eight scaffolding skills
- **WHEN** `verify:snippets` runs
- **THEN** it reports zero findings
- **Test:** `scripts/verify-snippets.test.mjs` › "the scaffolding skills hold no literal finding"

#### Scenario: a skill that writes keys outside their owner

- **GIVEN** a planted skill whose catalog snippet adds `items.title` for a screen `Items`
- **WHEN** `verify:snippets` runs over it with `--root`
- **THEN** it fails, naming `screen.Items.title`
- **Test:** `scripts/verify-snippets.test.mjs` › "fails a skill that writes a key outside its owner"

### Requirement: LIT-25 — Every kind has a recipe the rules prove

`docs/code-standards.md` §7 SHALL hold, for every refused kind of the family, a `// WRONG — <kind>`
code block and a `// RIGHT — <kind>` code block; the catalog kinds sit in §15.1. `pnpm
verify:snippets` SHALL lint each: a WRONG block must be reported with that kind and a RIGHT block
must have no report. The `arch` skill SHALL point to §7 for literals.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a recipe that does not fail

- **GIVEN** a planted §7 whose `// WRONG — route-path` block holds `ROUTE.ITEMS`
- **WHEN** `verify:snippets` runs over it with `--root`
- **THEN** it fails: the WRONG block is not reported with its kind
- **Test:** `scripts/verify-snippets.test.mjs` › "fails a WRONG recipe the rules do not report with its kind"

#### Scenario: a kind with no recipe

- **GIVEN** a planted §7 with no block for `storage-key`
- **WHEN** `verify:snippets` runs over it with `--root`
- **THEN** it fails and names the kind
- **Test:** `scripts/verify-snippets.test.mjs` › "fails a refused kind with no recipe"

#### Scenario: the arch skill points to the recipes

- **GIVEN** the `arch` skill
- **WHEN** `verify:snippets` runs
- **THEN** the skill cites `docs/code-standards.md` §7
- **Test:** `scripts/verify-snippets.test.mjs` › "the arch skill points to the literal recipes"

### Requirement: LIT-26 — One file can be checked alone

Linting one file with `pnpm exec eslint <file>` SHALL report for it exactly what linting the
repository reports for it. `pnpm verify:i18n-keys --file <file>` SHALL report only the findings of
the keys that file names or the block it belongs to owns. `docs/code-standards.md` §7 SHALL name
both commands.

**Evidence:** written at apply time, when the code exists.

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
