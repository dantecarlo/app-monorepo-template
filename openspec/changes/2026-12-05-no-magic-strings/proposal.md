# Proposal: no magic strings in the apps and packages

> **Status:** open

## Why

`docs/code-standards.md` §7 says "Every literal must live in a constant or enum", and its §21 row
backs that with `no-magic-numbers` and the literal audit of `verify:maps`. Both read numbers only.
Only one family of strings is checked: colours, by `verify:maps` check (C). No check reads any
other string.

The census in [`census.md`](census.md), taken by [`census.mjs`](census.mjs) at `8a40a88b`, counts
4,145 string literals in 812 non-test source files of `apps/*/src` and `packages/*/src`. Under
the rule below, 869 literals in 207 files would be refused. The largest groups:

- 230 JSX prop values: `variant="primary"`, `accessibilityRole="button"`, `type="button"`.
- 188 object values: the sample data of the Items source, and `packages/tooling`.
- 53 `'use client'` directives.
- 47 literal types outside a `*.type.ts`.

Six `*.type.ts` files also declare runtime `const` objects. §3.1 already homes those in
`*.constant.ts`.

The owner's words, verbatim:

- 2026-12-05 (translated from Spanish), relayed word for word by the Certifipago Arquitecto
  session: "the same in the template, there must be no magic strings. Everything should be
  centralized in its respective constants files, so it has to be classified, and strict rules
  and linters created for it. But I also mean when props are written, or everything related"
- 2026-12-05 (translated from Spanish), relayed the same way: "that is for the next version"
- 2026-12-05 (translated from Spanish), to this template's main session: "better you go ahead
  with it and declare all the specs to do it; let the Certifipago project adopt it"

## What changes

- **The census.** `census.mjs` classifies every string literal by kind, with the owner its
  constant belongs to. The apply phase re-runs it before each area it moves. It then becomes
  `scripts/report-magic-strings.mjs` (`pnpm report:magic-strings`), built on the rule's
  detector, so the report and the rule judge with one code (MAGIC-15).
- **The rule.** A new local rule, `local/no-magic-string`, runs at `error` over the source of
  every app and every package, wired by pattern (MAGIC-01, MAGIC-13). It allows only:
  - import and export specifiers (MAGIC-02);
  - literals inside `*.constant.*` (MAGIC-03);
  - literal types inside `*.type.*` (MAGIC-04);
  - strings inside `*.style.*` (MAGIC-05);
  - typed translation keys (MAGIC-06);
  - tests (MAGIC-07);
  - the four contexts the open questions recommend (MAGIC-08 to MAGIC-11).

  Each pass is a syntactic context written in the detector and proven by its cases. None is a
  list of exempted values or files. The rule takes no option. A disable comment in app or
  package source silences nothing (MAGIC-12).
- **One owner per literal family** (MAGIC-14):
  - Numbers stay with `no-magic-numbers`. Check (B) of `verify:maps` stays its whole-tree mirror.
  - Strings go to `local/no-magic-string`.
  - Check (C) of `verify:maps`, the colour audit, retires: a colour is a string the new rule
    already refuses outside the constant and style files.
  - `local/no-inline-tailwind-classname`, at `warn` on views only, retires: the new rule refuses
    a class string outside a style file in every file, at `error`.
  - `local/style-token-values` keeps judging what a style file's strings hold.
- **The constants move, area by area**, in the order of `tasks.md`, each to its fractal owner
  (`docs/architecture/shared.md` § 2):
  - A `ui/` block exports one constant object per variant, and its call sites pass a member
    (`design.md`).
  - The six `*.type.ts` const objects, with their derived aliases, move to `*.constant.ts`, as
    §3.1 states. Their tests follow their units (CORE-27, CORE-29, TOOLING-01).
- **The docs.** `docs/code-standards.md` §7 is rewritten: what counts, the allowed contexts, where
  a constant lives, the variant constant shape. Its §20 and §21 rows, the lint table and the
  `verify:maps` lines of `docs/harness.md`, and `docs/maps/global-map.md` follow.

## Open questions

The delta follows each recommendation. If the owner answers otherwise, the named requirement
changes before apply.

- **Q1 — `role`, `accessibilityRole` and `aria-*` values (50 literals).**
  - *Recommendation:* pass a literal `role` or `accessibilityRole`, and a literal `aria-*`
    attribute whose WAI-ARIA value type is a token, a boolean or a tristate. Refuse the
    free-text ones (`aria-label`, `aria-valuetext`, `aria-roledescription`): they are copy and
    go through `t()`.
  - *Why:* the vocabulary is closed by the WAI-ARIA spec and typed by React and React Native.
    jsx-a11y reads `role` and `aria-*` only when they are literals, so a constant would switch
    those checks off without a word. The value types come from `aria-query`, the table
    jsx-a11y already uses (MAGIC-09).
- **Q2 — `type` on an intrinsic `<button>` or `<input>` (14 literals).**
  - *Recommendation:* pass it on a lowercase intrinsic element only. A project component's `type`
    prop takes its block's constant.
  - *Why:* the value is the element's HTML contract, closed and typed by React
    (`'button' | 'submit' | 'reset'`). Every one of the 14 sits inside a `ui/` or template
    block, where a constant would only repeat the HTML name (MAGIC-10).
- **Q3 — A CSS value a token cannot carry (`'100%'`, `'none'`, `'currentColor'`, `'center'`).**
  - *Recommendation:* no pass. It moves to the block's `*.style.*`, where
    `local/style-token-values` already judges style values. A value that is a design decision
    becomes a token first, as the styling LAW says.
  - *Why:* a style value outside a style file is the kind of string the styling LAW already
    sends there (MAGIC-01, scenario "a CSS value outside a style file").
- **Q4 — A third-party API's own string (`animationType="fade"`, a Sentry level, a header name,
  `Platform.OS === 'ios'`).**
  - *Recommendation:* no pass. The seam that wraps the vendor (`ui/` or `src/lib/<seam>/`,
    code-standards §23) names it in its `*.constant.*`, typed by the vendor's own type
    (`satisfies ModalProps['animationType']`).
  - *Why:* a vendor swap then rewrites one constant file, which is the point of the seam
    (MAGIC-01, scenario "a vendor prop value").
- **Q5 — Literals the language or the framework forces (78 literals).**
  - These are 52 `'use client'` and one `'use cache'`, 24 `typeof x === 'string'` operands, and
    the middleware `config` export.
  - *Recommendation:* pass, by syntax: a directive prologue, an operand of a `typeof`
    comparison, and the initializer of a Next.js route segment export or the middleware
    `config` in a route file.
  - *Why:* a directive is a directive only as a literal. TypeScript narrows a `typeof`
    comparison only against a literal. Next.js reads segment config and `matcher` statically
    and ignores a variable (MAGIC-08).
- **Q6 — Strings that carry no word (64 literals: 48 `''`, 14 `' '`, 2 `'\n'`).**
  - *Recommendation:* pass `''` only. Refuse whitespace and separators, inside template literals
    too: a separator is a format, and its name (`LIST_SEPARATOR`) or a builder in the owner's
    constant file says what it is for.
  - *Why:* `''` names no value, as `0` names no number in the `no-magic-numbers` list
    (MAGIC-11).

## Out of scope

- **Numbers.** `no-magic-numbers` and check (B) of `verify:maps` stay as they are.
- **The root harness code** (`scripts/`, `eslint-local-rules/`, `.claude/skills/**`). It is not app
  or package source. Extending the rule's globs to it is a later change with its own census.
- **The i18n catalogs.** They are JSON, the one place copy lives. Their keys are typed by
  `TranslationKeyType` (code-standards §15.1).
- **Typed linting.** The rule stays syntactic, as every local rule is (`eslint.rules.mjs:111`).
  The reason is in `design.md`.
- **Tests, `*.d.ts`, and the generated `packages/supabase/src/types.ts`.** ESLint already ignores
  the generated file.

## Sequencing

Nothing is built before the owner approves this proposal. The apply phase starts after
dantecarlo/app-monorepo-template#108 merges: it moves the templates, the providers and the web
i18n into new folders, which are the folders several of these constants land in. T1 re-runs the
census on the merged tree before anything moves.

## Adoption by Certifipago

This change replaces Certifipago's own plan, TASK-quality-no-magic-strings for its 0.22.0, which
had the same order. Certifipago adopts the template's work through `docs/propagation.md`
(Step 3, scripts and gates first):

- **The rule and its detector:** `eslint-local-rules/magic-string.detect.mjs` and its wiring in
  `eslint.rules.mjs` and `eslint.config.mjs`, with `linterOptions.noInlineConfig` on the same
  globs.
- **Its cases:** `eslint-local-rules/magic-string.cases.mjs`, and the fixture-app cases in
  `eslint-local-rules/eslint-config.cases.mjs`. Certifipago runs them unchanged.
- **The report:** `scripts/report-magic-strings.mjs` and its test.
- **The retirements:** `verify:maps` check (C) and `local/no-inline-tailwind-classname`.
- **The docs:** code-standards §7 and its §20 and §21 rows, and the `docs/harness.md` lines.
- **Certifipago's own steps:**
  1. Run `pnpm report:magic-strings` for its own backlog.
  2. Move its constants area by area.
  3. Turn the rule on only when the report reads 0 refused. There is no allowlist to freeze a
     backlog in (code-standards §20).
  4. Its own answers to Q1 to Q6 follow the template's.

The Template → Certifipago parity row in `docs/INIT_AND_HARNESS_PLAN.md` records it.

## Affected specs

- `openspec/specs/harness/magic-strings/spec.md` (new, prefix `MAGIC`): added MAGIC-01 to MAGIC-15
- `openspec/specs/packages/core/spec.md`: modified CORE-27, CORE-29 (their tests follow the
  constants into `*.constant.test.ts`)
- `openspec/specs/packages/tooling/spec.md`: modified TOOLING-01 (the type test it cites moves
  with CORE-29's)
