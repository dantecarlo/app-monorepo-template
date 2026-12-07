# Verify report: 2026-12-05-src-structure-and-layer-contract

> **Verified:** 2026-12-07 at `4d8c39f3`

## Scenarios

Each test was run at that commit: the node suites `scripts/verify-architecture.test.mjs`, `scripts/docs-generate.test.mjs`, `scripts/verify-structure.test.mjs`, `scripts/verify-tests.test.mjs`, `scripts/validate.test.mjs` and `eslint-local-rules/index.test.mjs`, which runs every `*.cases.mjs`; and vitest on the cited files only, six of web and seven of mobile.

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| MOBILE-94 | the hook and the notifier it is given | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "a failed mutation hands its error toast to the provider's notifier" | green |
| MOBILE-94 | the root binds the notifier to the toast store | `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "the root layout queues a mutation's toast in the toast store" | green |
| MOBILE-72 | the block sets the glyphs | `apps/mobile/src/components/ui/StatusBar/__tests__/StatusBar.component.test.tsx` › "sets the status bar to the glyph style it is given" | green |
| MOBILE-72 | the style type of the theme seam | `apps/mobile/src/components/ui/StatusBar/__tests__/StatusBar.component.test.tsx` › "takes the glyph style of the theme seam" | green |
| MOBILE-72 | a file outside the block imports the status bar | Not covered | — |
| MOBILE-86 | a screen with a header and content | `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content" | green |
| MOBILE-86 | a floating footer clears the content | `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content" | green |
| MOBILE-86 | a list part in error | `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header" | green |
| MOBILE-87 | an info screen from props | `apps/mobile/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section" | green |
| MOBILE-87 | an info link | `apps/mobile/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler" | green |
| MOBILE-87 | a wall with its action | `apps/mobile/src/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back" | green |
| MOBILE-88 | the index route | `apps/mobile/src/app/__tests__/index.route.test.tsx` › "the index route renders one screen" | green |
| MOBILE-88 | the app's screens | `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates" | green |
| WEB-100 | the hook and the notifier it is given | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "a failed mutation hands its error toast to the provider's notifier" | green |
| WEB-100 | the root binds the notifier to the toast store | `apps/web/src/app/__tests__/providers.test.tsx` › "the root providers queue a mutation's toast in the toast store" | green |
| WEB-60 | a block outside the seam imports next-intl | Not covered | — |
| WEB-91 | a screen with a header and content | `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content" | green |
| WEB-91 | a floating footer clears the content | `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content" | green |
| WEB-91 | a list part in error | `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header" | green |
| WEB-92 | an info screen from props | `apps/web/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section" | green |
| WEB-92 | an info link | `apps/web/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler" | green |
| WEB-92 | a wall with its action | `apps/web/src/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back" | green |
| WEB-93 | the home route | `apps/web/src/app/__tests__/page.test.tsx` › "the home route renders one screen with the summary as its part" | green |
| WEB-93 | the app's screens | `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates" | green |
| ARCH-01 | the contract of this repository | `scripts/verify-architecture.test.mjs` › "the layer contract of this repository is well formed" | green |
| ARCH-01 | a layer named twice, or an unknown target | `scripts/verify-architecture.test.mjs` › "a contract that names a layer twice or imports an unknown layer is refused" | green |
| ARCH-01 | a cycle between layers | `scripts/verify-architecture.test.mjs` › "a contract whose layers import each other in a cycle is refused" | green |
| ARCH-02 | the apps of this repository | `scripts/verify-architecture.test.mjs` › "the apps of this repository match the layer contract" | green |
| ARCH-02 | a folder no layer names | `scripts/verify-architecture.test.mjs` › "a folder under src that no layer names is refused" | green |
| ARCH-02 | the global constants | `scripts/verify-architecture.test.mjs` › "a shared constant under src/constants passes" | green |
| ARCH-02 | a child folder its block does not allow | `scripts/verify-architecture.test.mjs` › "a child folder its block does not allow is refused" | green |
| ARCH-02 | a suffix the layer does not allow | `scripts/verify-architecture.test.mjs` › "a file whose suffix its layer does not allow is refused" | green |
| ARCH-03 | the apps of this repository | `scripts/verify-structure.test.mjs` › "the blocks of this repository have their entries and barrels" | green |
| ARCH-03 | a block without its entry or barrel | `scripts/verify-structure.test.mjs` › "a block without its entry or its barrel is refused" | green |
| ARCH-03 | a provider without its provider entry | `scripts/verify-structure.test.mjs` › "a provider block without its provider entry is refused" | green |
| ARCH-03 | a block layer the contract adds | `scripts/verify-structure.test.mjs` › "the block layers come from the contract" | green |
| ARCH-04 | a ui block that reads a store | `eslint-local-rules/layer-imports.cases.mjs` › "a ui block that imports a store is refused" | green |
| ARCH-04 | an import its row lists | `eslint-local-rules/layer-imports.cases.mjs` › "an import of a layer its row lists passes" | green |
| ARCH-04 | every form of a specifier | `eslint-local-rules/layer-imports.cases.mjs` › "a type-only import, a re-export and an import() are judged" | green |
| ARCH-04 | a test | `eslint-local-rules/layer-imports.cases.mjs` › "a test file is not judged" | green |
| ARCH-04 | the apps of this repository | `eslint-local-rules/layer-imports.cases.mjs` › "every file of the repository's apps passes" | green |
| ARCH-05 | a screen that reaches another screen | `eslint-local-rules/layer-imports.cases.mjs` › "a screen that imports another screen is refused" | green |
| ARCH-05 | a service domain that reaches another domain | `eslint-local-rules/layer-imports.cases.mjs` › "a service domain that imports another domain is refused" | green |
| ARCH-05 | a ui block that renders another | `eslint-local-rules/layer-imports.cases.mjs` › "a ui block that renders another ui block passes" | green |
| ARCH-06 | the suffix | `eslint-local-rules/index.test.mjs` › "a provider file passes the suffix rule" | green |
| ARCH-06 | a provider holding its own logic | `eslint-local-rules/index.test.mjs` › "a provider file is judged as a view" | green |
| ARCH-06 | a provider with no test | `scripts/verify-tests.test.mjs` › "a provider with no test is reported missing" | green |
| ARCH-07 | the blocks of this repository | `scripts/docs-generate.test.mjs` › "the layer tree and the import matrix match the contract" | green |
| ARCH-07 | a layer added with no regeneration | `scripts/docs-generate.test.mjs` › "a layer added to the contract leaves the layer tree stale" | green |
| ARCH-07 | the architecture gate reads the docs | `scripts/verify-architecture.test.mjs` › "an architecture doc whose layer tree differs from the contract is refused" | green |
| ARCH-08 | the five skills | `scripts/verify-architecture.test.mjs` › "the skills that place code cite the layer contract" | green |
| ARCH-08 | a layer list restated by hand | Not covered | — |
| ARCH-09 | a hook one screen uses, placed at the root | Not covered | — |
| ARCH-10 | the registry of this repository | `scripts/validate.test.mjs` › "the registry of this repository passes its gate" | green |
| SEAM-09 | the base rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the base rules" | green |
| SEAM-09 | the React rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app that declares react inherits the React rules" | green |
| SEAM-09 | the filename rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the filename and folder rules" | green |
| SEAM-09 | the styling pillar | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the styling pillar" | green |
| SEAM-09 | the logic-in-hook rules | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the logic-in-hook rules" | green |
| SEAM-09 | the suffix contract | `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the suffix contract" | green |
| SEAM-09 | the dependency seam | `eslint-local-rules/dependency-seam.cases.mjs` › "a new app under apps/ inherits the rule with no config change" | green |
| SEAM-09 | no block names an app | `eslint-local-rules/eslint-config.cases.mjs` › "no ESLint config or rule names an app" | green |
| DOCDRIFT-06 | the lists match their sources | `scripts/docs-generate.test.mjs` › "the skill, agent and gate step lists match their sources" | green |
| DOCDRIFT-06 | a skill added with no regeneration | `scripts/docs-generate.test.mjs` › "a skill missing from the generated skills list is named stale" | green |
| DOCDRIFT-06 | a list that holds the entries of two owners | `scripts/docs-generate.test.mjs` › "the inventories write one block per owner of their entries" | green |
| DOCDRIFT-06 | the renderers | `scripts/docs-generate.test.mjs` › "the tree and table renderers are deterministic" | green |
| TMPL-02 | a screen that reaches ui directly | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that imports a ui block is refused" | green |
| TMPL-02 | a screen on a template | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders a template passes" | green |
| TMPL-02 | a screen exported through memo | `eslint-local-rules/screen-templates.cases.mjs` › "a screen exported through memo or a later export is judged" | green |
| TMPL-02 | hand layout inside a template | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders its own element inside its template is refused" | green |
| TMPL-02 | a screen file with no component | `eslint-local-rules/screen-templates.cases.mjs` › "a screen file with no component is refused" | green |
| TMPL-02 | an app with no templates folder | `eslint-local-rules/screen-templates.cases.mjs` › "an app without templates is not judged" | green |
| TMPL-03 | a template that reads data | `eslint-local-rules/screen-templates.cases.mjs` › "a template that imports a data, copy or routing module is refused" | green |
| TMPL-03 | a template on ui blocks | `eslint-local-rules/screen-templates.cases.mjs` › "a template that composes ui blocks passes" | green |
| TMPL-03 | a preset on the base template | `eslint-local-rules/screen-templates.cases.mjs` › "a preset that builds on the base template through its barrel passes" | green |
| TMPL-03 | a template's hook and a host primitive | `eslint-local-rules/screen-templates.cases.mjs` › "a template's hooks and a host primitive are judged" | green |
| UIC-02 | a template that declares its own props | `scripts/docs-generate.test.mjs` › "a template whose type file does not take its contract is named" | green |

## Gate

- `pnpm validate`: not run locally, at the main session's word while the machine's memory is short. CI runs it on the pull request's head, this archive, and the pull request's checks hold its exit code.

## Not verified

- MOBILE-72 and WEB-60, the scenario of an import outside the seam: no test of the app reads its imports; `local/dependency-seam` refuses one (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails it.
- ARCH-08, a layer list restated by hand: no check tells a restated list from a quoted example; the pull request review and G-architecture read it.
- ARCH-09, a hook one screen uses placed at the root: a validator's verdict is an agent's, no runner replays it over a fixture, and `validate-all` has no evals yet.
