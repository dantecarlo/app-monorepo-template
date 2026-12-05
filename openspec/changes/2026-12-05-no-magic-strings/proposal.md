# Proposal: no magic strings, and the literal family

> **Status:** open

## Why

`docs/code-standards.md` §7 says "Every literal must live in a constant or enum". Today only part
of that is checked:

- **Strings.** No check reads them, but for colours (`verify:maps` check (C)). The census in
  [`census.md`](census.md), taken by [`census.mjs`](census.mjs) at `8a40a88b`, counts 4,145 string
  literals in 812 non-test source files of `apps/*/src` and `packages/*/src`; 869 in 207 files
  would be refused. The largest groups: 230 JSX prop values (`variant="primary"`), 188 object
  values, 53 `'use client'` directives, 47 literal types outside a `*.type.ts`.
- **Numbers.** `no-magic-numbers` passes an object value and a `const` initializer, and the
  selector meant to refuse a number in JSX matches nothing (its `[value=/…/]` attribute tests
  strings only). [`census-family.mjs`](census-family.mjs) counts 40 numbers the unified policy
  refuses: 25 in JSX, 12 `const` initializers, 3 object values (`opacity: 0.7`).
- **Colours.** 8 raw colours sit in constant files, which check (C) exempts: the Google glyph of
  both apps.
- **Copy.** No gate reads it. Certifipago's rule would refuse nothing in the template today.
- **Catalog keys.** 96 of the 102 leaves of the catalogs hang from no owning block, and 6 are
  used nowhere. Nothing checks either.

The owner's words, verbatim, every one translated from Spanish:

- 2026-12-05, relayed word for word by the Certifipago Arquitecto session: "the same in the
  template, there must be no magic strings. Everything should be centralized in its respective
  constants files, so it has to be classified, and strict rules and linters created for it. But I
  also mean when props are written, or everything related"
- 2026-12-05, relayed the same way: "that is for the next version"
- 2026-12-05, to this template's main session: "better you go ahead with it and declare all the
  specs to do it; let the Certifipago project adopt it"
- 2026-12-05 07:55, relayed by the main session, on widening this change to the whole literal
  family: "Yes, all of it; you create everything needed so the rule comes out solid"
- 2026-12-05 07:57, relayed the same way: "everything we do should not stay only as rules, but
  also how the agents can apply it, and not keep bouncing off the linter"

The three members this change takes from Certifipago's wave carry the owner's approvals there:

- 2026-12-03 11:40, TASK-quality-no-magic-values: "Yes, fix it, especially those; nothing must be
  left with magic numbers"
- 2026-12-03 11:42, TASK-quality-no-literal-ui-strings: "Yes, correct it"
- 2026-12-03 12:16, TASK-i18n-keys-mirror-owner: "Yes, I approve it", after "every solution you
  give me must be architecturally correct, not just a patch"

## What changes

- **One classifier, four members, one owner per kind** (`design.md` Decision 1, LIT-20):
  - **No magic values.** A new rule, `local/no-magic-value`, refuses a string or a number outside
    its allowed contexts (LIT-01 to LIT-12). It replaces the core `no-magic-numbers` (Q7).
  - **No magic values, visual.** `local/style-token-values` reads every source file but the
    tokens for a raw colour, constant files included (LIT-13).
  - **No literal UI strings.** A new rule, `local/no-ui-literal`, with the semantics of
    Certifipago's rule of that name, refuses copy in views and `ui/` defaults (LIT-14).
  - **Translation keys mirror their owner.** A new gate, `pnpm verify:i18n-keys`, refuses a
    catalog node with no owning block, an unused key and a wrongly cased segment (LIT-15 to
    LIT-17).
- **The allowed contexts** are syntax, never a list: import specifiers, constant, type, style
  and token files, typed translation keys, tests, and the four the open questions recommend. No
  rule takes an option (LIT-18).
- **The agent's path** (`design.md` Decision 4): every report names its fix (LIT-22); a fix is
  offered where it cannot change meaning (LIT-23); `pnpm verify:snippets` holds the eight
  scaffolding skills to the rules (LIT-24) and §7's WRONG and RIGHT recipe of every kind
  (LIT-25); one file can be checked alone (LIT-26). Each is its own task, per rule.
- **The report.** `census.mjs` becomes `scripts/report-literals.mjs` (`pnpm report:literals`) on
  the classifier, so the report and the rules judge with one code (LIT-21).
- **The values move, area by area**, in the order of `tasks.md`, each to its fractal owner: one
  `as const` object per `ui/` variant (`design.md` Decision 2); the six type-file const objects
  into constant files, their derived types where code-standards §3.1 places them; the Google glyph colours and the
  pressed opacity into tokens.
- **The docs.** `docs/code-standards.md` §7 and §15.1 are rewritten, with their §20 and §21 rows,
  the lint and `verify:maps` lines of `docs/harness.md`, and `docs/maps/global-map.md`.

## Open questions

The deltas follow each recommendation. If the owner answers otherwise, the named requirement
changes before apply.

- **Q1 — `role`, `accessibilityRole` and `aria-*` values (50 literals).**
  - *Recommendation:* pass a literal `role` or `accessibilityRole`, and a literal `aria-*`
    attribute whose WAI-ARIA value type is a token, a boolean or a tristate. The free-text ones
    (`aria-label`) are copy, refused by `local/no-ui-literal`.
  - *Why:* the vocabulary is closed by WAI-ARIA and typed by React and React Native. jsx-a11y
    reads `role` and `aria-*` only as literals, so a constant would switch its checks off
    (LIT-10).
- **Q2 — `type` on an intrinsic `<button>` or `<input>` (14 literals).**
  - *Recommendation:* pass it on a lowercase intrinsic element only.
  - *Why:* the value is the element's HTML contract, closed and typed by React. All 14 sit in
    `ui/` or template blocks, where a constant would repeat the HTML name (LIT-11).
- **Q3 — A CSS value a token cannot carry (`'100%'`, `'none'`, `'currentColor'`).**
  - *Recommendation:* no pass. It moves to the block's `*.style.*`.
  - *Why:* a style value outside a style file is what the styling LAW already sends there.
- **Q4 — A third-party API's own string (`animationType="fade"`, `Platform.OS === 'ios'`).**
  - *Recommendation:* no pass. The seam that wraps the vendor names it in its constant file,
    typed by the vendor's own type.
  - *Why:* a vendor swap then rewrites one constant file, the point of the seam.
- **Q5 — Literals the language or the framework forces (78 literals).**
  - These are 52 `'use client'`, one `'use cache'`, 24 `typeof` operands and the middleware
    `config`.
  - *Recommendation:* pass, by syntax.
  - *Why:* a directive is a directive only as a literal; TypeScript narrows `typeof` only against
    a literal; Next.js reads segment config statically (LIT-09).
- **Q6 — Strings that carry no word (64 literals: 48 `''`, 14 `' '`, 2 `'\n'`).**
  - *Recommendation:* pass `''` only. A separator gets a name in its owner's constant file.
  - *Why:* `''` names no value, as `0` names no number (LIT-12).
- **Q7 — Numbers in the new rule, in place of the core `no-magic-numbers`.**
  - *Recommendation:* yes. `local/no-magic-value` reads numbers with the core rule's passes
    (`-1` to `2`, an array or type index) and refuses object values and `const` initializers too.
  - *Why:* the core rule cannot meet two of the five pieces the owner asked of every rule: its
    message cannot name the file a number moves to, and it cannot suggest an existing constant.
    It also covers Certifipago's `detectObjects: true` (LIT-02, LIT-20).
- **Q8 — No fix for copy.**
  - *Recommendation:* accept it. `local/no-ui-literal` offers no suggestion; its message names
    the key path under the owner and the translator.
  - *Why:* a catalog entry needs a text in every locale, which only its author can write. A fix
    that wrote one locale would leave the others untranslated (LIT-23).
- **Q9 — The catalog keys move in a sequel change.**
  - *Recommendation:* this change builds and proves the keys gate, its codemod and its recipe on
    planted catalogs, and the skills write new keys under their owners. A sequel change moves
    the 96 leaves under their owners (`design.md` Decision 3), deletes the 6 unused ones and
    adds the gate to `pnpm validate`.
  - *Why:* about fifty requirements of apps/web, apps/mobile, packages/core and packages/i18n
    name a key path that moves. Their rewrite needs the key map approved first, and a gate joins
    the validation gate only at zero (code-standards §20).

**Also needs the owner's yes**, as changes to existing checks: the core `no-magic-numbers` and its
twin (Q7), the dead JSX number selector, `verify:maps` checks (B) and (C) and
`local/no-inline-tailwind-classname` retire; `local/style-token-values` widens; `pnpm
verify:snippets` joins the validation gate.

## Out of scope

- **The lint-hardening members** of the same wave: inline disables, JSX spread, strict ES,
  single-object params, the force-law sweep, check-the-present, const case, type placement and
  the helper menu. They are harness/lint-rules. This change follows their rulings as §3.1 and
  §4 state them when the apply runs: a derived type goes where §3.1 puts it, and every fixed
  value is ALL_CAPS.
- **The root harness code** (`scripts/`, `eslint-local-rules/`, `.claude/skills/**`). Extending the
  rules to it is a later change with its own census.
- **Native strings and a video app.** The template has neither; Certifipago keeps its
  `verify:native-strings` for its Kotlin modules and its video exception.
- **Typed linting.** The rules stay syntactic (`eslint.rules.mjs:111`); the reason is in
  `design.md`.
- **Tests, `*.d.ts`, and the generated `packages/supabase/src/types.ts`.**

## Sequencing

Nothing is built before the owner approves this proposal. The apply starts after
dantecarlo/app-monorepo-template#108 merges: it moves the templates, the providers and the web
i18n into new folders, where several of these constants land. T1 re-runs both censuses on the
merged tree first. The sequel change of Q9 follows this one's archive.

## Adoption by Certifipago

This change replaces Certifipago's TASK-quality-no-magic-strings, and gives its other three
members one shape. Certifipago adopts through `docs/propagation.md` (Step 3, scripts and gates
first):

- **TASK-quality-no-magic-strings and TASK-quality-no-magic-values:**
  `eslint-local-rules/literal.detect.mjs`, `local/no-magic-value` with its cases, the widened
  `local/style-token-values`, the retirements, and `scripts/report-literals.mjs`. Its
  `detectObjects: true` and the colour check reading `*.constant.ts` are both met here.
- **TASK-quality-no-literal-ui-strings:** its merged `local/no-ui-literal` re-based on the
  classifier. It drops its set of untranslated values by naming the brand and the languages in
  its i18n package. Its Kotlin gate and video exception stay its own.
- **TASK-i18n-keys-mirror-owner:** `scripts/verify-i18n-keys.mjs`, `scripts/i18n-move-key.mjs`
  and the §15.1 hierarchy. Its ADR 0002 amendment and its own key moves stay its own.
- **All four:** `scripts/verify-snippets.mjs`, the §7 recipes and the skills' snippets.
- **Certifipago's own steps:** run `pnpm report:literals` for its backlog, move its values area by
  area, and turn each rule on only when its count is 0. There is no allowlist to freeze a backlog
  in (code-standards §20). Its answers to Q1 to Q9 follow the template's.

The Template → Certifipago parity row in `docs/INIT_AND_HARNESS_PLAN.md` records it.

## Affected specs

- `openspec/specs/harness/literals/spec.md` (new, prefix `LIT`): added LIT-01 to LIT-26
- `openspec/specs/packages/core/spec.md`: modified CORE-27, CORE-29 (their value tests follow the
  constants into `*.constant.test.ts`)
