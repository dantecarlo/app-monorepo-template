# Proposal: screens are templates filled by props

> **Status:** open

## Why

Every screen in the template lays itself out by hand. On mobile, `ItemsDashboardScreen` composes
`Screen`, `SafeAreaView`, `ScrollView` and an absolutely positioned nav, sets its own padding,
and handles loading and error inside each card. The next screen repeats that work and drifts
from the last one, so no product built from the template starts from a stable base.

Qik, a client project the owner worked on, solves this with compound screen templates:

- A base page owns the scroll, the header, the footer and the keyboard.
- About a dozen templates build on it: success, stopper, empty, product info, contract, survey.
- A screen only passes props: a success screen there is about 40 lines, its copy and one handler.

Its costs show what to avoid:

- Its prop contracts are written down nowhere.
- No template has an error state.
- Its presets read their own copy and flags.
- No check forces a screen onto a template.
- Its numbered atomic folders remain.

This change adopts the pattern into the template's own structure. It copies no code, and it
closes those gaps. An independent review of the first draft, on 2026-12-02, found claims the code
contradicts; its corrections are folded in.

The owner's words, verbatim:

- 2026-11-29 (translated from Spanish): "review the Qik project, they had a clear structure of how
  their screens looked, and they only used props to update them, and I liked that quite a lot
  because it simplifies development a lot and makes everything reusable"
- 2026-11-30 (translated from Spanish): "Also analysing Qik and being able to replicate its
  template system for the components, sections and screen so that the app and web and any other
  product always has a stable base and always reuses the same and only creates something if it
  does not exist"
- 2026-11-30 (translated from Spanish): "That has to be analysed well, because I do not want its
  cell system, molecules, etc., but that it fits with what we have"
- 2026-12-02 (translated from Spanish), relayed word for word by the Certifipago architect,
  answering whether the template should start now: "YES"
- 2026-12-02 (translated from Spanish), in this session: "I confirm both"
- 2026-12-02 (translated from Spanish), on where templates live: "or we can put another folder
  called templates that calls ui, so we have a double layer of abstraction"
- 2026-12-02 (translated from Spanish), on `/init`: "that it is inside init whether the templates
  are wanted and we keep developing them, because if they are not wanted they are deleted and
  not vice versa"
- 2026-12-02 (translated from Spanish), on imports: "if there are templates the rule should
  change so that the import is only from templates, but in templates the imports must only be
  from ui"
- 2026-12-02 (translated from Spanish): "Yes, redo it with everything we talked about"

## What changes

### Two layers, each with one job

- **`src/components/ui/`** keeps the look and the UI kit, as today.
- **`src/components/templates/`** is new in each app. A template composes `ui/` blocks and
  positions them. It carries no look of its own: the positions-only lint already holds every
  file outside `ui/` to that. It imports no kit either, so swapping the kit rewrites `ui/` and no
  template.
- **A screen** renders one template and fills it with props from its hook. Content only one
  screen has lives under that screen's own `components/`, which may use `ui/`, as today.
- There are no atoms, molecules or organisms.

### The import layering, by rule

Both rules judge an app only when it has a `src/components/templates/` folder.

- **`local/screen-imports-templates`.** From `@/components/**`, a `*.screen.tsx` imports only
  `@/components/templates/*`, never `@/components/ui/*`, and renders a template at its root. It
  keeps its hooks, its copy, routing and analytics.
- **`local/template-imports-ui`.** A file under `templates/` imports only:
  - `@/components/ui/*`;
  - its own parts;
  - the layout primitives no `ui/` block wraps (`View`, `ScrollView`);
  - the layout constants and types.

  It never imports a service, a query hook, a store, i18n or the router, so a template reads
  nothing but its props.

### The look a template needs goes to `ui/` first

- `ui/Screen` gains a `safeArea` prop. The seam of `react-native-safe-area-context` in
  `.agents/contracts/dependencies.json` grows to include `ui/Screen`.
- `ui/ScreenHeader` gains an `elevated` variant: the shadow once the content scrolls.
- `ui/ScreenFooter` is new.
- `ui/StatusMessage` is new: an illustration slot, a heading, a message and actions, with a
  `tone` of `success`, `wall`, `empty` or `error`. `EmptyState` and `ErrorState` keep their APIs
  and render it, so they stop being near copies of each other.
- `ui/LoadingSkeleton` gains a section shape; today it is a single bar.

### The base, `templates/ScreenTemplate`, in the core

It is never pruned.

- **Parts:** `Root`, `Header`, `Content`, `Footer` and `Section`. They are exported as named
  parts, so a server route can render them.
- **What it owns:** the scroll, the elevated header and, on mobile, the footer that stays above
  the keyboard.
- **Data states belong to each `Section`, not to the page.** A `state` union of:
  - `ready`;
  - `loading`;
  - `empty`, with its message;
  - `error`, with `onRetry` and the `code` that `ErrorState` takes.

  An empty search result no longer hides the search box that produced it.

### The presets, an optional capability

The capability is `screen-templates`. It is on by default, and `/init` prunes it on no.

- **The first two presets:**
  - `templates/InfoTemplate`: titled sections of label and value rows, plus a link section.
  - `templates/StatusTemplate`: a success or a wall.

  Each ships with a demo screen and route that use it, an About screen and an update wall, so
  neither ships without a consumer.
- **The `/init` question** asks whether the project wants the preset templates. On no, the
  prune removes:
  - the presets, with their demo screens and routes;
  - their rows in the catalog;
  - their requirements, through regions of each app spec;
  - the test of the prune boundary.

  That suite proves no kept file imports a preset.
- **A project that says no** keeps the base and the two rules. It builds no preset it does not
  want, and its screens still render `ScreenTemplate`.

### What a screen is, on web

A route entry renders exactly one screen. A server fragment the route streams in, such as
today's `ItemsSummary`, is a part of the screen that owns the route: it lives under that screen's
`components/` and is handed to the screen as a prop.

### The existing screens move onto the base

- **`ItemsDashboard`** on both apps.
- **`Login`** on both apps. `ui/AuthShell` stays the look, and `templates/AuthTemplate`, in the
  core, composes it.
- **The web home route** renders one screen.

### The catalog

`docs/architecture/screen-templates.md` lists every template with its parts and its props. It
also holds the decision tree a screen walks before anything new is created. Its test fails in
two cases:

- a template has no row;
- a row's parts or props differ from the template's `*.type.ts`.

### The rules and skills

- **The LAW** "Look in `ui/` before creating a component" changes to: a screen looks in
  `templates/`, and a template looks in `ui/`.
- **`verify:structure` and the folder-casing rule** learn `templates/`.
- **The `screen` skill** names the template before it writes a file. A screen no template fits
  goes first through the `component` skill, which adds the template with its catalog row in the
  same change. A one-off layout uses the base `ScreenTemplate`, and becomes a template when a
  second screen repeats it.
- **§21** gains the rows of the two rules.

### The record

- ADR `docs/decisions/0004-screens-are-templates.md`.
- The parity row, template → Certifipago.

## Out of scope

- **Later presets**, each its own change when a product needs it: `ListTemplate`,
  `DetailTemplate` (with a hero metric), `FormTemplate` and `SettingsTemplate`.
- **The `/init` executor.** Today `pnpm init` only renames the template (`docs/manifest.md`). This
  change declares the capability, its claims and its question. The pruning itself runs once the
  planned executor exists.
- **Certifipago's adoption**, through its own tasks (`TASK-mobile-screen-templates`,
  `TASK-web-screen-templates`), starting with the About screen and the update wall.
- **Any code or text from Qik.** It is a client project; only the pattern is adopted.

## Affected specs

- `openspec/specs/apps/web/spec.md`: adds WEB-90 to WEB-93.
- `openspec/specs/apps/mobile/spec.md`: adds MOBILE-85 to MOBILE-88.
- `openspec/specs/harness/screen-templates/spec.md` (new, prefix `TMPL`): adds TMPL-01 to TMPL-05.
