# Screen templates

> **Governs:** `packages/ui-contracts/src`, `eslint-local-rules/screen-templates.detect.mjs`, `eslint-local-rules/screen-templates.constant.mjs`, `eslint-local-rules/data-state.detect.mjs`, `eslint-local-rules/data-state.constant.mjs`

<!-- region web-next -->
> **Governs:** `apps/web/src/templates`

<!-- endregion web-next -->

<!-- region mobile-expo -->
> **Governs:** `apps/mobile/src/templates`

<!-- endregion mobile-expo -->
> **Verified against the code:** 2026-12-19 at `74bde380`

A screen renders a template at its root, and a template composes `ui/` blocks
(decision [0004](../decisions/0004-screens-are-templates.md)). This page is the
catalog of the templates both apps ship: what each one is for, its parts and
its props. The tables are generated from `@app/ui-contracts` and each app's
template type files by `pnpm docs:generate`; the prose around them is written
by hand.

## The two levels

| Level      | Lives in                    | Imports or renders                                                                                                                                                 | Holds by                         |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Screen     | `src/screens/<Name>/`       | imports templates, its own `components/`, `hooks/` and `models/`, the app's `lib/`; renders template elements, its own components, `Suspense` and fragments        | `local/screen-imports-templates` |
| Template   | `src/templates/` | `ui/` blocks, its own files, another template's barrel, `react`, `@app/ui-contracts`, `View`, `StyleSheet` and `Platform`, the layout constants, the tokens, types | `local/template-imports-ui`      |
| Data state | the block that draws data   | one `state: DataStateType`, built by `toDataState` and rendered by `ui/AsyncBoundary`, never `isLoading`, `isError` and `isEmpty` side by side                     | `local/data-state-contract`      |

A template renders only what its props carry: no query, store, translator or
router. The screen reads the data and the copy through its hook and hands them
to the template. Both apps take each template's props from one contract of
`@app/ui-contracts`, so a screen fills the same template with the same props on
web and on mobile; a prop only one platform has is declared in that app's type
file, on top of the contract.

## Before a new screen: pick its template

1. Is it a sign-in or sign-up form? → `AuthTemplate`.
2. Is it a success that closes a flow, a notice, or a wall that blocks the app?
   → `StatusTemplate`.
3. Is it read-only information: a hero, sections of rows, bullets, links or
   text, and a footer action? → `InfoTemplate`.
4. Anything else → the base `ScreenTemplate`: its `Root`, a `Header`, a
   `Content` or a `List`, and a `Footer`. Each block that draws data takes one
   `state` and renders it with `AsyncBoundary`, the project's loading, empty
   and error blocks or its own.
5. Does a second screen repeat a layout built on the base? Then that layout
   becomes a template: add it through the `component` skill, with its contract
   in `@app/ui-contracts` and its markers here, in the same change.

## Catalog

Each table holds a row per part: the props its contract declares, and the
props one app adds on its own. `pnpm docs:generate --check`, a step of the
gate, fails when a table is stale, when a template has no markers here, or
when a part's props take nothing from its contract.

The base templates ship with every project.

### `ScreenTemplate`

`Root` holds the screen: `safeArea`, and on mobile `avoidKeyboard`, which keeps
a docked `Footer` above the keyboard. `Header` takes `ScreenHeader`'s props and
elevates once the content scrolls. `Content` is a `scroll` or `static` region;
on mobile it takes a pull-to-refresh. `List` renders `ScreenList`: its header
stays, and its data state renders under it in place of the items. `Footer` is
`docked`, or `floating` over the content, which then leaves room for it by
itself.

<!-- generated:screen-templates/ScreenTemplate -->

| Part      | Props (the contract)                                      | Only on web  | Only on mobile            |
| --------- | --------------------------------------------------------- | ------------ | ------------------------- |
| `Content` | `children`, `variant`                                     | —            | `onRefresh`, `refreshing` |
| `Footer`  | `children`, `variant`                                     | —            | —                         |
| `Header`  | `actionLabel`, `backLabel`, `onAction`, `onBack`, `title` | `actionName` | `actionName`              |
| `List`    | `header`, `items`, `keyOf`, `renderItem`, `state`         | —            | `onRefresh`               |
| `Root`    | `children`, `safeArea`                                    | —            | `avoidKeyboard`           |

<!-- /generated:screen-templates/ScreenTemplate -->

### `AuthTemplate`

`AuthCard`'s brand, title and form card, one `AuthField` per entry of
`fields`, the submit button and, when `social` is set, another provider under a
divider, positioned on `ScreenTemplate`.

<!-- generated:screen-templates/AuthTemplate -->

| Part           | Props (the contract)                                                                                                                                                 | Only on web | Only on mobile |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------- |
| `AuthTemplate` | `brandLabel`, `fields`, `hidePasswordLabel`, `isSubmitting`, `logo`, `onSubmit`, `showPasswordLabel`, `social`, `submitDisabled`, `submitLabel`, `subtitle`, `title` | —           | —              |

<!-- /generated:screen-templates/AuthTemplate -->

<!-- region screen-templates -->

The preset templates are the capability `screen-templates`: `/init` asks for
them, and on no the prune removes them with their contracts, their demo screens
and their tables here.

### `InfoTemplate`

A hero (an illustration, a title and a description), typed sections (rows of
label and value, bullets, links or text) and an optional footer with a meta
line and a primary action. An About screen is props only. Demo: the About
screen, at `/about`.

<!-- generated:screen-templates/InfoTemplate -->

| Part           | Props (the contract)                                         | Only on web | Only on mobile |
| -------------- | ------------------------------------------------------------ | ----------- | -------------- |
| `InfoTemplate` | `backLabel`, `footer`, `hero`, `onBack`, `sections`, `title` | —           | —              |

<!-- /generated:screen-templates/InfoTemplate -->

### `StatusTemplate`

A `tone` of `success`, `info` or `wall`, a heading, a message, an
`illustration` slot, a primary and an optional secondary action in a docked
footer. A wall renders no way back. Demo: the update wall, at `/update`.

<!-- generated:screen-templates/StatusTemplate -->

| Part             | Props (the contract)                                                           | Only on web | Only on mobile |
| ---------------- | ------------------------------------------------------------------------------ | ----------- | -------------- |
| `StatusTemplate` | `illustration`, `message`, `primaryAction`, `secondaryAction`, `title`, `tone` | —           | —              |

<!-- /generated:screen-templates/StatusTemplate -->

<!-- endregion screen-templates -->
