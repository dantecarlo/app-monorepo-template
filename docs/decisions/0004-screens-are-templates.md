# ADR 0004 — Screens render templates, templates compose ui

- Status: Accepted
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

## Decision

**A screen renders a template, and a template composes `ui/` blocks.** In an app that has
`src/components/templates/`:

1. **A screen** (`src/screens/**/*.screen.tsx`) imports nothing from `@/components/ui/` and
   returns a template element, or `null`, from every `return` of its exported component. It reads
   the data, the copy and the routes, and hands them to the template as props.
   `local/screen-imports-templates` holds it at `error`.
2. **A template** (`src/components/templates/<Name>/`) imports only `ui/` blocks, its own files,
   another template through its barrel, the layout primitives no `ui/` block wraps, the layout
   constants, the tokens and types. It renders only its props: no query, store, translator or
   router. `local/template-imports-ui` holds it at `error`.
3. **The base templates are core.** `ScreenTemplate` (named parts `Root`, `Header`, `Content`,
   `Footer`, `Section`, each `Section` carrying its own data state) and `AuthTemplate` ship with
   every project. **The presets are the capability `screen-templates`**: `InfoTemplate` and
   `StatusTemplate` with their demo screens, which `/init` asks for and prunes on no.
4. **One catalog**, `docs/architecture/screen-templates.md`, lists every template with its parts
   and props and the decision tree a new screen walks; its tables are generated from
   `@app/ui-contracts` and the template type files by `pnpm docs:generate`, and
   `pnpm docs:generate:check` fails a stale one.
5. **A template is added, never improvised.** The `screen` skill names the template before it
   writes a file; a screen no template fits sends the `component` skill to add one, with its
   catalog row, in the same change. A one-off layout uses `ScreenTemplate`, and becomes a
   template when a second screen repeats it.

## Consequences

- A layout is written once. A look a screen needs becomes a variant of a `ui/` block or a prop of
  a template, never a class in the screen, which keeps the styling LAW's single layer.
- A server fragment of a screen (the web items summary) lives under that screen's `components/`
  and reaches it as a prop from the route, so the route still renders one screen.
- The cost is one more folder per layout and a prop contract to keep in the catalog; the catalog
  test makes the drift loud instead of silent.
- Not covered: whether the template a screen picks is the right one, and the prose of the
  catalog under each table, which review reads.
