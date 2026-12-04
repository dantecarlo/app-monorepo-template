# Tasks: deterministic-prune

Each task is built test first: its scenario's test is written and seen red before the code.

- [x] T1 — the condition grammar and the selection rule in `scripts/manifest-owners.mjs`: `region a+b`, its findings, the function that reads a text for a selection, `dropRegions` on top of it; `scripts/manifest.test.mjs` cases; MANIFEST-01 written from the code as it stands · Requirements: MANIFEST-01, MANIFEST-02, MANIFEST-03, MANIFEST-04 · Commit: 6362bc48
- [x] T2 — `packages/tooling/src/prune-boundary.mjs` judges a kept file without every region whose condition names the pruned capability · Requirements: TOOLING-20 · Commit: 48239e5f
- [x] T3 — the screen-templates generator takes the apps it reads, every app present by default · Requirements: TMPL-01 · Commit: 1dfac2e5
- [x] T4 — `scripts/prune-boundary.docs.test.mjs`: every capability alone and every preset, each with `template-maintainer`; the four documentation checks over what remains; seen red on the six spec headers · Requirements: DOCDRIFT-09 · Commit: 039038cf
- [x] T5 — the six spec headers split, only the pruned document's citation in its region; the 45 overlapping citations moved into regions whose condition names both capabilities, in backticks; `scripts/doc-paths.detect.mjs` and its cases without the two-prune exception · Requirements: DOCDRIFT-07, DOCDRIFT-09 · Commit: 51ec847a
- [x] T6 — `scripts/prune-plan.mjs` and `pnpm prune:plan`, its manifest claim and global map row · Requirements: MANIFEST-05 · Commit: 140d3685
- [x] T7 — `docs/manifest.md` § Regions (the condition, the selection rule, marking held by the gate, the plan command), `openspec/README.md` § 2.2, `docs/INIT_AND_HARNESS_PLAN.md` Stage 6.2 (the executor's order) and its finding row, `docs/code-standards.md` § 21 only if the owner asks for its row · Requirements: none · Commit: 6b78584b
- [x] T8 — re-verification: every doc and spec whose governed files this change moved is re-read and its `Verified against the code` line moved; the parity row for Certifipago · Requirements: none · Commit: 4eb1e537

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it.
-->
