# Delta: harness/dependency-seams

> **Change:** `2026-12-03-data-access-layered-queries`

## ADDED Requirements

### Requirement: SEAM-17 — A lib seam's public type names no vendor

The harness SHALL refuse, through `local/seam-type-vendor-free` at `error` with no allowlist, an
import, a re-export or an `import()` type of a package whose category in
`.agents/contracts/dependencies.json` is not `core`, in a non-test `apps/*/src/lib/**/*.type.ts`,
so the vendor a seam wraps stays behind its hook, helper and adapter files and a caller never
learns the vendor's shapes; a `core` package, the seam's own types, and the seam's other files
SHALL pass.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a vendor type in a seam's public type

- **GIVEN** `apps/web/src/lib/query/useAppQuery.type.ts` importing or re-exporting a type of
  `@tanstack/react-query`, and a lib type of the other app importing `posthog-js`
- **WHEN** ESLint runs
- **THEN** each is reported, and `react`, the seam's own types, the seam's hook and a test pass
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "seam-type-vendor-free refuses a vendor import in a seam's public type"
