# Proposal: screens are templates filled by props

> **Status:** archived — 2026-12-03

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

### The revision of 2026-12-03

Ten tasks of the first draft were built. Then an independent review on fable read them and Certifipago's adoption proposal. It found the following holes:

- **No list host.** The base had no list and no pull-to-refresh, and the template rule forbade adding them.
- **Data states with no consumer.** The states of `Section` were rendered by no screen. They held only the project's own fallbacks and dropped the empty state's call to action.
- **A third mechanism for states.** `Section` duplicated `ui/AsyncBoundary`, which already existed and no screen used.
- **Evadable rules.** A screen exported through `memo` or `export { X }`, or a template's `hooks/` file, escaped them.
- **A full-screen block in `ui/`.** `ui/AuthShell` is a full-screen layout, and `AuthTemplate` bypassed the base.
- **Web and mobile drift.** The same template took different props on each app, and nothing held them to one contract.
- **A preset that does not fit.** `InfoTemplate` could not carry an About screen with a hero, bullets and an action.
- **A hand-kept catalog.** It skipped the type-alias props.

The owner's words, verbatim:

- 2026-12-03 (translated from Spanish): "every component, section or screen, above all the
  component, must have states for error, loading and empty screens. And these reference their
  own or the project's"
- 2026-12-03 (translated from Spanish), on how that is held: "It goes in a lint rule"
- 2026-12-03 (translated from Spanish): "everything you propose to me should always be
  architectural. Not just small patches"
- 2026-12-03 (translated from Spanish): "And is it better to move that from the components to the
  sections? Would it not be a wrapper of another wrapper? And are the sections necessary or can
  the components be used directly in the templates?"
- 2026-12-03 (translated from Spanish): "Yes, let's do it without section, and apply what you
  recommended to me too"

The sections below describe the change as revised. Where the first draft differs, the revision
wins, and the tasks from T11 on build the difference.

## What changes

### Two layers, each with one job

- **`src/components/ui/`** keeps the look, the UI kit and every host primitive with behaviour.
  The hosts are the surface, the scroll, the list, the refresh and the keyboard.
- **`src/components/templates/`** is new in each app. A template composes `ui/` blocks and
  positions them. It carries no look of its own, imports no kit and reads nothing but its props.
- **A screen** renders one template and fills it with props from its hook. Content only one
  screen has lives under that screen's own `components/`, which may use `ui/`, as today.
- **A full-screen layout is a template, never a `ui/` block.**
- **There are no atoms, molecules or organisms.**

### One contract for both apps: `@app/ui-contracts`

- **A new types-first package**, `packages/ui-contracts`, declares once:
  - the props contract of every template and of each of its parts;
  - the data state.
- **Each app implements those contracts.** A template's `*.type.ts` aliases or extends its
  contract.
- **A prop only one platform has** is declared in that app's type file, on top of the contract. Examples are the mobile keyboard avoidance and an app's own icon names. The catalog lists it as platform-only.
- **Shared shapes replace platform ones.** A sign-in field is a `kind` (email, password or text)
  and a value callback. Each app maps that to its own input props.
- **No drift by construction.** A screen on web and a screen on mobile fill the same template with
  the same props.
- **The seam.** The package is registered in `.agents/contracts/dependencies.json`. It is
  imported only by the apps' templates, `ui/` blocks, `lib/query` and screen hooks and models.

### Data states: one owner, held by lint

- **One data state.** `DataStateType` in `@app/ui-contracts` is a union of:
  - `ready`;
  - `refreshing` (the data stays shown);
  - `loading`;
  - `empty`, with an optional title, message and call to action;
  - `error`, with an optional code, title, message and retry.
- **A pure `toDataState` builds it from a query result.** The screen hook calls it.
- **`ui/AsyncBoundary` is its single renderer**, in two modes:
  - **with `state`**, it renders the children when the data is `ready` or `refreshing`, and the
    state's fallback otherwise;
  - **without `state`**, it is today's Suspense and error boundary, for data that streams in.

  It renders the project's own blocks by default: `LoadingSkeleton`, `EmptyState` and
  `ErrorState`. A block passes its own through `fallbacks`, per state. Its default error renders
  `ErrorState` instead of the raw error message.

- **The state goes on the block that draws the data, not on a page section.** A card keeps its
  frame and title, and the state replaces only its content. `ScreenTemplate.Section` is removed.
- **`local/data-state-contract` holds it, at `error`:**
  - a props interface under `src/components/` or `src/screens/` that declares two or more of
    `isLoading`, `isError` and `isEmpty` is refused, so the state travels as one `DataStateType`;
  - a component whose props declare a `DataStateType` must render it with `AsyncBoundary`, or
    hand it to the element that does.

  A lone `isLoading` on a button stays: it is an action's state, not a data state.

### The look a template needs goes to `ui/` first

- **`ui/Screen`** is the surface: `safeArea` and, on mobile, `avoidKeyboard`. On mobile it is the
  only file under `src/components` that reads `react-native-safe-area-context`.
- **New host blocks:**
  - `ui/ScreenScroll` (mobile) holds the scroll, the scroll position and pull-to-refresh;
  - `ui/ScreenList` (both apps) is a list with a header slot. Its data state renders inside the
    list, under the header, and on mobile it takes pull-to-refresh.
- **`ui/ScreenHeader`** gains an `elevated` variant: the shadow once the content scrolls.
- **`ui/ScreenFooter`** is new.
- **`ui/StatusMessage`** is new: an illustration slot, a heading, a message and actions. Its
  `tone` is `success`, `info`, `wall`, `empty` or `error`. `EmptyState` and `ErrorState` render
  it.
- **`ui/LoadingSkeleton`** gains a section shape.
- **`ui/AuthCard` replaces `ui/AuthShell`.** It keeps the look: the brand, the title and the
  glass form card. Its full-screen positioning moves to `AuthTemplate`.
- **The content's maximum width** comes from a token.

### The base, `templates/ScreenTemplate`, in the core

It is never pruned.

- **Parts:** `Root`, `Header`, `Content`, `List` and `Footer`, exported as named parts so a
  server route can render them. Each part only positions.
- **`Content`** takes a `variant` of `scroll` or `static`. On mobile it renders
  `ui/ScreenScroll` with an optional pull-to-refresh.
- **`List`** renders `ui/ScreenList`: items, a key, an item renderer, a header and a
  `DataStateType`. An empty search result therefore keeps the search box that produced it.
- **`Footer`** takes a `variant` of `docked` or `floating`:
  - `docked` renders `ui/ScreenFooter`, above the keyboard on mobile;
  - `floating` lays a nav over the content, and `Content` leaves room for it by itself.

  This replaces the first draft's `dockClearance` prop.

- **`Header`** elevates once the content scrolls.

### The presets, an optional capability

The capability is `screen-templates`. It is on by default, and `/init` prunes it on no.

- **`templates/InfoTemplate`** has a hero (illustration, title, description) and typed sections:
  - rows of label and value;
  - bullets;
  - links;
  - text.

  An optional footer carries a meta line and a primary action. An About screen is props only,
  with no screen-made block.

- **`templates/StatusTemplate`** takes a `tone` of `success`, `info` or `wall`. Its actions sit
  in a docked `Footer`.
- **Demo screens.** Each preset ships with a demo screen and route that use it, an About screen
  and an update wall.
- **The `/init` question** asks whether the project wants the preset templates. On no, the prune
  removes:
  - the presets, with their contracts in `@app/ui-contracts`, their demo screens and their
    routes;
  - their catalog rows and their spec regions;
  - the test of the prune boundary.

  That suite proves no kept file imports a preset.

- **A project that says no** keeps the base, `AuthTemplate` and the rules.

### What a screen is

- **On web, a route entry renders exactly one screen.** A fragment the route streams in, such as
  `ItemsSummary`, is a part of the screen that owns the route. It lives under that screen's
  `components/` and is handed to the screen as a prop.
- **A screen's JSX is made only of:**
  - template elements;
  - its own `components/`;
  - `Suspense`;
  - fragments.

  It renders no intrinsic element, no `react-native` primitive and no `@/components/*` other
  than a template.

### The import layering, by rule

Both rules judge an app only when it has a `src/components/templates/` folder.

- **`local/screen-imports-templates`** finds every component a screen file exports. That covers a
  plain function, `memo` and `forwardRef`, `export { X }` and `export default X`. It reports:
  - a screen file with none;
  - a return that is not a template element;
  - an element in the tree outside what a screen may render;
  - an import of `@/components/*` other than `@/components/templates/*`.
- **`local/template-imports-ui`** judges every file under `templates/`, the `hooks/` and
  `models/` of a template included. A template imports only:
  - `@/components/ui/*`;
  - its own files, and another template through its barrel;
  - `react` and `@app/ui-contracts`;
  - the tokens and the layout constants;
  - from `react-native`, only `View`, `StyleSheet` and `Platform`;
  - types.

  It never imports a service, a query hook, a store, i18n or the router.

### The existing screens move onto the base

- **`ItemsDashboard`** on both apps:
  - its hook returns each data state through `toDataState`;
  - its cards take one `state` and render it with `AsyncBoundary`;
  - its nav is a floating `Footer`.
- **`Login`** on both apps renders `AuthTemplate`, which is built on `ScreenTemplate` and
  `ui/AuthCard`.
- **The web home route** renders one screen.

### The catalog, generated

- **`docs/architecture/screen-templates.md`** keeps the decision tree and the prose by hand.
- **Its tables are generated**: one row per template, with each part, each prop and the
  platform-only props. They are generated from `@app/ui-contracts` and the apps' template type
  files, with the TypeScript compiler, so type aliases resolve.
- **`pnpm docs:generate`** writes them between markers. It is a generic generator: B, the
  documentation change that follows, registers more generators in it.
- **`pnpm docs:generate --check`** is a gate step. It fails when a table is stale, or when a
  template's type file does not take its props from `@app/ui-contracts`.

### The rules and skills

- **The LAW** "Look in `ui/` before creating a component" changes to: a screen looks in
  `templates/`, and a template looks in `ui/`.
- **`verify:structure` and the folder-casing rule** learn `templates/`.
- **The `screen` skill** names the template before it writes a file. A screen no template fits
  goes first through the `component` skill, which adds the template and its contract in the same
  change. A one-off layout uses the base `ScreenTemplate`, and becomes a template when a second
  screen repeats it.
- **The `component` skill** gives a block that draws data one `state` rendered by
  `AsyncBoundary`.
- **§21**:
  - gains the rows of the three rules and of the generated catalog;
  - the row of §17's data states moves from `review` to `local/data-state-contract`.

### The record

- ADR `docs/decisions/0004-screens-are-templates.md`, `Proposed` until the archive.
- The parity row, template → Certifipago.

## Out of scope

- **Later presets**, each its own change when a product needs it: `ListTemplate` (the base
  `List` part covers a list screen until then),
  `DetailTemplate` (with a hero metric), `FormTemplate` and `SettingsTemplate`.
- **The `/init` executor.** Today `pnpm init` only renames the template (`docs/manifest.md`). This
  change declares the capability, its claims and its question. The pruning itself runs once the
  planned executor exists.
- **Certifipago's adoption**, through its own tasks (`TASK-mobile-screen-templates`,
  `TASK-web-screen-templates`), starting with the About screen and the update wall.
- **Any code or text from Qik.** It is a client project; only the pattern is adopted.

## Affected specs

- `openspec/specs/apps/web/spec.md`: adds WEB-90 to WEB-94; modifies WEB-01 and WEB-02 (the summary
  becomes a part of the dashboard screen), WEB-12 (the sign-in template submits its form in
  place, so the form hook takes no event), WEB-59 (its evidence loses the summary), WEB-04 and
  WEB-07 (the dashboard cards draw one data state each, with their own fallbacks or the
  project's) and WEB-63 (the query result adds `isFetching`, which a refreshing state reads); removes
  WEB-27 and WEB-71, the async boundary's own fallbacks, which WEB-94 replaces.
- `openspec/specs/apps/mobile/spec.md`: adds MOBILE-85 to MOBILE-89; modifies MOBILE-46 (the busy
  labels, the async boundary's own fallbacks gone), MOBILE-77 (the auth card in place of the auth
  shell), MOBILE-78 (the boundary's retry), MOBILE-15 to MOBILE-18 and MOBILE-20 (the dashboard
  cards draw one data state each, which now gives the list's loading, empty and results
  scenarios a test) and MOBILE-61 (the query result adds `isFetching`); removes MOBILE-70, which
  MOBILE-89 replaces.
- `openspec/specs/harness/screen-templates/spec.md` (new, prefix `TMPL`): adds TMPL-01 to TMPL-07.
- `openspec/specs/packages/ui-contracts/spec.md` (new, prefix `UIC`): adds UIC-01 and UIC-02.
