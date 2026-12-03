# Screen templates

A screen renders a template at its root, and a template composes `ui/` blocks
(decision [0004](../decisions/0004-screens-are-templates.md)). This page is the
catalog of the templates both apps ship: what each one is for, its parts and
its props. `scripts/screen-templates-catalog.test.mjs` holds every row to the
template's `index.ts` and `*.type.ts`, so a template with no row, or a row
whose parts or props drifted, fails `pnpm verify:screen-templates:test`.

## The two levels

| Level    | Lives in                    | Imports                                                                                   | Holds by                         |
| -------- | --------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| Screen   | `src/screens/<Name>/`       | templates, its own `components/`, `hooks/` and `models/`, the app's `lib/`                 | `local/screen-imports-templates` |
| Template | `src/components/templates/` | `ui/` blocks, its own files, another template's barrel, layout primitives, tokens, types | `local/template-imports-ui`      |

A template renders only what its props carry: no query, store, translator or
router. The screen reads the data and the copy and hands them to the template.

## Before a new screen: pick its template

1. Is it a sign-in or sign-up form? → `AuthTemplate`.
2. Is it a success that closes a flow, or a wall that blocks the app? →
   `StatusTemplate`.
3. Is it read-only information in titled sections of label and value rows? →
   `InfoTemplate`.
4. Anything else → the base `ScreenTemplate`, its `Section`s carrying each
   block's data state.
5. Does a second screen repeat a layout built on the base? Then that layout
   becomes a template: add it through the `component` skill, with its row
   here, in the same change.

## Catalog

The base templates ship with every project.

| Template         | App    | Parts                                            | Props                                                                                                                                                       |
| ---------------- | ------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ScreenTemplate` | web    | `Root`, `Header`, `Content`, `Footer`, `Section` | `children`, `dockClearance`, `safeArea`, `state`                                                                                                            |
| `ScreenTemplate` | mobile | `Root`, `Header`, `Content`, `Footer`, `Section` | `avoidKeyboard`, `children`, `dockClearance`, `safeArea`, `state`                                                                                           |
| `AuthTemplate`   | web    | `AuthTemplate`                                   | `brandLabel`, `fields`, `hidePasswordLabel`, `logo`, `onSubmit`, `showPasswordLabel`, `social`, `submitDisabled`, `submitLabel`, `subtitle`, `title` |
| `AuthTemplate`   | mobile | `AuthTemplate`                                   | `brandLabel`, `fields`, `hidePasswordLabel`, `isSubmitting`, `logo`, `onSubmit`, `showPasswordLabel`, `social`, `submitLabel`, `subtitle`, `title`   |

- **`ScreenTemplate`**: `Root` holds the screen (`safeArea`, and on mobile
  `avoidKeyboard`, which keeps the `Footer` above the keyboard); `Header` takes
  `ScreenHeader`'s props and elevates once the content scrolls; `Content` is the
  scrolling column, with `dockClearance` leaving room for a nav docked over it;
  `Section` renders its children when its `state` is `ready`, or the section
  skeleton, the empty message or the error with its retry.
- **`AuthTemplate`**: the brand shell, one `AuthField` per entry of `fields`,
  the submit button and, when `social` is set, another provider under a
  divider.

<!-- region screen-templates -->

The preset templates are the capability `screen-templates`: `/init` asks for
them, and on no the prune removes them with their demo screens.

| Template         | App    | Parts            | Props                                                                          |
| ---------------- | ------ | ---------------- | ------------------------------------------------------------------------------ |
| `InfoTemplate`   | web    | `InfoTemplate`   | `backLabel`, `links`, `onBack`, `sections`, `title`                            |
| `InfoTemplate`   | mobile | `InfoTemplate`   | `backLabel`, `links`, `onBack`, `sections`, `title`                            |
| `StatusTemplate` | web    | `StatusTemplate` | `illustration`, `message`, `primaryAction`, `secondaryAction`, `title`, `tone` |
| `StatusTemplate` | mobile | `StatusTemplate` | `illustration`, `message`, `primaryAction`, `secondaryAction`, `title`, `tone` |

- **`InfoTemplate`**: titled `sections` of label and value rows, then the
  screen's own `links` block. Demo: the About screen, at `/about`.
- **`StatusTemplate`**: a `tone` of `success` or `wall`, a heading, a message,
  an `illustration` slot, a primary and an optional secondary action. A wall
  renders no way back. Demo: the update wall, at `/update`.

<!-- endregion screen-templates -->
