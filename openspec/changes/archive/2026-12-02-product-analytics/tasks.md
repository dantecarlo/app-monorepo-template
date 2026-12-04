# Tasks: product-analytics

- [x] T1 — the analytics port in `packages/core`: closed event union, property shapes, `TrackParamsType`, `pickTrackedProperties`, `createNoopAnalytics`, exported from the barrel; `@app/tooling/type-errors` for its type tests · Requirements: CORE-29, CORE-30, TOOLING-01, TOOLING-22 · Commit: b8b211fb
- [x] T2 — the web seam and PostHog adapter · Requirements: WEB-89 · Commit: 821e241f
- [x] T3 — the mobile seam and PostHog adapter · Requirements: MOBILE-84 · Commit: 08e4825e
- [x] T4 — `docs/analytics.md` and its test over the closed list · Requirements: ANLY-01 · Commit: 0990ade7
- [x] T5 — the lint rules `no-analytics-pii-property` and `analytics-property-shape`, wired at `error` · Requirements: ANLY-03, ANLY-04 · Commit: 4ab7fcd3
- [x] T6 — the `product-analytics` skill, its Router row and the §21 enforcement rows · Requirements: ANLY-02 · Commit: 18f98532
- [x] T7 — ADR 0003, the manifest claims and the parity-ledger row (Certifipago #967, #969 → template) · Requirements: none · Commit: 7465f5a1
