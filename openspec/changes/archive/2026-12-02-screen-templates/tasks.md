# Tasks: screen-templates

- [x] T1 — the `ui/` look first, both apps: `Screen` `safeArea` (and its seam), `ScreenHeader` `elevated`, `ScreenFooter`, `StatusMessage` behind `EmptyState` and `ErrorState`, the section skeleton · Requirements: WEB-90, MOBILE-85 · Commit: 769435c
- [x] T2 — `templates/ScreenTemplate` on web: the named parts and the `state` of `Section`, test first · Requirements: WEB-91 · Commit: 5adbc5c
- [x] T3 — `templates/ScreenTemplate` on mobile, with the keyboard-sticky footer · Requirements: MOBILE-86 · Commit: 2126b4a
- [x] T4 — `verify:structure`, the folder-casing rule and the `ui/` LAW learn `templates/`; the two import rules, wired at `error` · Requirements: TMPL-02, TMPL-03 · Commit: 1748e55
- [x] T5 — the existing screens on the base: `ItemsDashboard` (and the web route's one screen, `ItemsSummary` as its part), `Login` on `templates/AuthTemplate` · Requirements: WEB-93, MOBILE-88 · Commit: 25d04cc
- [x] T6 — the presets `InfoTemplate` and `StatusTemplate` with their demo screens, both apps · Requirements: WEB-92, MOBILE-87 · Commit: e296a69
- [x] T7 — the catalog `docs/architecture/screen-templates.md` and its test against the type files · Requirements: TMPL-01 · Commit: 71909ec
- [x] T8 — the capability `screen-templates` in the manifest, its regions, its `/init` question and its prune-boundary test · Requirements: TMPL-05 · Commit: 6c581ad
- [x] T9 — the `screen` and `component` skills read the catalog first; the §21 rows · Requirements: TMPL-04 · Commit: b3ebe0b
- [x] T10 — ADR 0004 and the parity row (template → Certifipago) · Requirements: none · Commit: 4e11146

The revision of 2026-12-03 (proposal § The revision of 2026-12-03) supersedes the `Section` of T2
and T3 and the hand-kept catalog of T7; the tasks below build it, test first.

- [x] T11 — `packages/ui-contracts`: `DataStateType` and `toDataState`, the contracts of every template and of each `ScreenTemplate` part, its seam and its manifest claim · Requirements: UIC-01, UIC-02 · Commit: 75a6797
- [x] T12 — `ui/` on both apps: `AsyncBoundary` renders a `DataStateType` with the project's or a block's own fallbacks; `StatusMessage` `info`; `ScreenList`, and on mobile `ScreenScroll` and `Screen` `avoidKeyboard`; `AuthCard` in place of `AuthShell`; the content width token; `AuthTemplate` on its contract, built on `ScreenTemplate` and `AuthCard`, and `Login` on both apps on it · Requirements: WEB-12, WEB-27, WEB-71, WEB-90, WEB-92, WEB-94, MOBILE-46, MOBILE-70, MOBILE-77, MOBILE-78, MOBILE-85, MOBILE-87, MOBILE-89 · Commit: 79efbd6d
- [x] T13 — `ScreenTemplate` on both apps without `Section`: `Content` variants, the `List` part, the `docked` and `floating` `Footer`, its types from the contract · Requirements: WEB-91, MOBILE-86 · Commit: 78b0cc38
- [x] T14 — `ui/BulletList`; `InfoTemplate` with its hero and typed sections, `StatusTemplate` with `info` and a docked footer, both on their contracts; `About` and `UpdateWall` on them, `About` filled by its hook · Requirements: WEB-90, WEB-92, WEB-93, MOBILE-85, MOBILE-87, MOBILE-88 · Commit: bc7103a7
- [x] T15 — `ItemsDashboard` on both apps: its hook returns data states through `toDataState`, its cards render one `state` through `AsyncBoundary`, its nav is a floating `Footer`; `useAppQuery` adds `isFetching` · Requirements: WEB-04, WEB-07, WEB-63, WEB-94, MOBILE-15, MOBILE-16, MOBILE-17, MOBILE-18, MOBILE-20, MOBILE-61, MOBILE-89 · Commit: 5effe2c9
- [x] T16 — the rules: `local/screen-imports-templates` finds every export and judges the whole tree, `local/template-imports-ui` judges all of `templates/`, the new `local/data-state-contract`; their cases · Requirements: TMPL-02, TMPL-03, TMPL-06 · Commit: b219bce4
- [x] T17 — `pnpm docs:generate` and its check step, the screen-templates generator over the contracts, the conformance check; the catalog's hand test retired · Requirements: TMPL-01, TMPL-07, UIC-02 · Commit: e5d979a0
- [x] T18 — the docs, skills, LAW, §21 rows, ADR 0004, the manifest and the parity row follow the revision · Requirements: TMPL-04, TMPL-05 · Commit: 1d683999
