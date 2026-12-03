# ADR 0004 — Screens render templates, templates compose ui

- Status: Proposed
- Date: 2026-12-03
- Deciders: The owner (change `2026-12-02-screen-templates`), template maintainers

## Context

The owner, 2026-11-29 (translated from Spanish): "review the Qik project, they had a clear
structure of how their screens looked, and they only used props to update them, and I liked that
quite a lot because it simplifies development a lot and makes everything reusable". And on
2026-11-30 (translated from Spanish): "That has to be analysed well, because I do not want its
cell system, molecules, etc., but that it fits with what we have".

Before this change a screen composed `ui/` blocks and raw markup at its root. Two screens with the
same layout wrote it twice, each with its own loading, error and empty handling, and nothing
checked that a screen reused the layout another screen had already solved. The LAW "Look in
`ui/` before creating a component" held the blocks, not the layouts made of them.

A review of the first draft found that its base had no list host, that the data states of its
`Section` part duplicated `ui/AsyncBoundary` and had no consumer, that a screen exported through
`memo` or a template's `hooks/` escaped the rules, and that the two apps took different props for
the same template. The owner, 2026-12-03 (translated from Spanish): "every component, section or
screen, above all the component, must have states for error, loading and empty screens. And these
reference their own or the project's", "It goes in a lint rule", and "Yes, let's do it without
section, and apply what you recommended to me too".

## Decision

**A screen renders a template, and a template composes `ui/` blocks.** In an app that has
`src/components/templates/`:

1. **A screen** (`src/screens/**/*.screen.tsx`) exports a component that renders a template at
   its root, its JSX made only of template elements, its own `components/`, `Suspense` and
   fragments, and imports nothing else from `@/components/`. It reads the data, the copy and the
   routes through its hook and hands them to the template as props.
   `local/screen-imports-templates` holds it at `error`.
2. **A template** (`src/components/templates/<Name>/`, its `hooks/` and `models/` included)
   imports only `ui/` blocks, its own files, another template through its barrel, `react`, its
   contract from `@app/ui-contracts`, `View`, `StyleSheet` and `Platform`, the layout constants,
   the tokens and types. It renders only its props. Every host primitive with behaviour (the
   surface, the scroll, the list, the refresh, the keyboard) is a `ui/` block: `Screen`,
   `ScreenScroll`, `ScreenList`, `ScreenHeader`, `ScreenFooter`. `local/template-imports-ui` holds
   it at `error`.
3. **One contract for both apps.** `@app/ui-contracts` declares the props of every template and
   of each part of `ScreenTemplate`, and the data state. Each app's template type file aliases or
   extends its contract and adds only the props its platform has.
4. **One data state, rendered by one block.** `DataStateType` is `ready`, `refreshing`, `loading`,
   `empty` or `error`, built by `toDataState` in the screen's hook. The block that draws the data
   takes it as one `state` and renders it with `ui/AsyncBoundary`, through the project's
   `LoadingSkeleton`, `EmptyState` and `ErrorState` or its own fallback per state, so a card keeps
   its frame while its content loads or fails. `local/data-state-contract` holds it at `error`.
5. **The base templates are core.** `ScreenTemplate` (named parts `Root`, `Header`, `Content`,
   `List` and `Footer`, each only positioning) and `AuthTemplate` ship with every project. **The
   presets are the capability `screen-templates`**: `InfoTemplate` and `StatusTemplate` with their
   contracts and demo screens, which `/init` asks for and prunes on no.
6. **One catalog**, `docs/architecture/screen-templates.md`, holds the decision tree a new screen
   walks by hand; its tables are generated from `@app/ui-contracts` and the template type files by
   `pnpm docs:generate`, and `pnpm docs:generate:check` fails a stale one or a part that takes no
   contract.
7. **A template is added, never improvised.** The `screen` skill names the template before it
   writes a file; a screen no template fits sends the `component` skill to add one, with its
   contract and its table, in the same change. A one-off layout uses `ScreenTemplate`, and becomes
   a template when a second screen repeats it.

## Consequences

- A layout is written once, and a screen fills the same template with the same props on web and
  on mobile. A look a screen needs becomes a variant of a `ui/` block or a prop of a template,
  never a class in the screen, which keeps the styling LAW's single layer.
- Every block that draws data shows its loading, empty and error states, and a lint rule, not
  review, finds the one that drops them.
- A server fragment of a screen (the web items summary) lives under that screen's `components/`
  and reaches it as a prop from the route, so the route still renders one screen.
- The cost is one more folder per layout and a contract to keep in `@app/ui-contracts`; the
  generated catalog makes the drift loud instead of silent.
- Not covered: whether the template a screen picks is the right one, whether a block's own
  fallback fits it, and the prose of the catalog around each table, which review reads.
