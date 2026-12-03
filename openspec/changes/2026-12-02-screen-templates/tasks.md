# Tasks: screen-templates

- [x] T1 — the `ui/` look first, both apps: `Screen` `safeArea` (and its seam), `ScreenHeader` `elevated`, `ScreenFooter`, `StatusMessage` behind `EmptyState` and `ErrorState`, the section skeleton · Requirements: WEB-90, MOBILE-85 · Commit: 769435c
- [x] T2 — `templates/ScreenTemplate` on web: the named parts and the `state` of `Section`, test first · Requirements: WEB-91 · Commit: 5adbc5c
- [x] T3 — `templates/ScreenTemplate` on mobile, with the keyboard-sticky footer · Requirements: MOBILE-86 · Commit: 2126b4a
- [x] T4 — `verify:structure`, the folder-casing rule and the `ui/` LAW learn `templates/`; the two import rules, wired at `error` · Requirements: TMPL-02, TMPL-03 · Commit: 1748e55
- [x] T5 — the existing screens on the base: `ItemsDashboard` (and the web route's one screen, `ItemsSummary` as its part), `Login` on `templates/AuthTemplate` · Requirements: WEB-93, MOBILE-88 · Commit: 25d04cc
- [ ] T6 — the presets `InfoTemplate` and `StatusTemplate` with their demo screens, both apps · Requirements: WEB-92, MOBILE-87 · Commit: —
- [ ] T7 — the catalog `docs/architecture/screen-templates.md` and its test against the type files · Requirements: TMPL-01 · Commit: —
- [ ] T8 — the capability `screen-templates` in the manifest, its regions, its `/init` question and its prune-boundary test · Requirements: TMPL-05 · Commit: —
- [ ] T9 — the `screen` and `component` skills read the catalog first; the §21 rows · Requirements: TMPL-04 · Commit: —
- [ ] T10 — ADR 0004 and the parity row (template → Certifipago) · Requirements: none · Commit: —
