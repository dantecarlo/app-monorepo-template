# Verify report: deterministic-prune

> **Verified:** 2026-12-04 at `4eb1e537`

## Scenarios

Each test file was run on its own after the last task, with its own exit code and counts:
`scripts/manifest.test.mjs` 46 passed, `scripts/prune-plan.test.mjs` 2, `scripts/verify-doc-paths.test.mjs` 10,
`scripts/docs-generate.test.mjs` 14, `scripts/prune-boundary.docs.test.mjs` 6, the four
`scripts/prune-boundary.<capability>.test.mjs` suites 3, 2, 4 and 4, and the tooling package's suite 48; every
one exit 0, none failed or skipped.

| Requirement | Scenario                                                    | Test                                                                                                                                         | Result |
| ----------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| MANIFEST-01 | an owner the manifest does not know                         | `scripts/manifest.test.mjs` › "a registry entry whose owner is missing or undeclared is reported"                                            | green  |
| MANIFEST-02 | a region of two choices                                     | `scripts/manifest.test.mjs` › "a region of two choices goes with the prune of either"                                                        | green  |
| MANIFEST-03 | a condition out of order                                    | `scripts/manifest.test.mjs` › "a condition repeated, unsorted or undeclared is reported"                                                     | green  |
| MANIFEST-03 | an endregion that does not repeat the condition             | `scripts/manifest.test.mjs` › "an endregion must repeat its region's condition"                                                              | green  |
| MANIFEST-04 | a selection                                                 | `scripts/manifest.test.mjs` › "a selection keeps exactly the regions its choices meet"                                                       | green  |
| MANIFEST-04 | unbalanced markers                                          | `scripts/manifest.test.mjs` › "a text with unbalanced regions is refused, not guessed"                                                       | green  |
| MANIFEST-05 | the plan of a preset                                        | `scripts/prune-plan.test.mjs` › "the plan of a preset lists what its unchosen capabilities take and changes nothing"                         | green  |
| MANIFEST-05 | an unknown choice                                           | `scripts/prune-plan.test.mjs` › "a choice that is neither a preset nor a capability is refused"                                              | green  |
| DOCDRIFT-07 | a path that is gone                                         | `scripts/verify-doc-paths.test.mjs` › "a cited path that does not exist is refused"                                                          | green  |
| DOCDRIFT-07 | a line past the end                                         | `scripts/verify-doc-paths.test.mjs` › "a cited line past the end of the file is refused"                                                     | green  |
| DOCDRIFT-07 | a reversed range                                            | `scripts/verify-doc-paths.test.mjs` › "a cited range whose end precedes its start is refused"                                                | green  |
| DOCDRIFT-07 | what is not a path                                          | `scripts/verify-doc-paths.test.mjs` › "placeholders, globs, app-relative paths and fenced examples are not read"                             | green  |
| DOCDRIFT-07 | a skill's own relative path                                 | `scripts/verify-doc-paths.test.mjs` › "a skill's own relative path resolves from its folder"                                                 | green  |
| DOCDRIFT-07 | a skill path that resolves nowhere                          | `scripts/verify-doc-paths.test.mjs` › "a skill path that resolves from neither the root nor its folder is refused"                           | green  |
| DOCDRIFT-07 | the files outside the check                                 | `scripts/verify-doc-paths.test.mjs` › "audits, ADRs and archived changes are not read"                                                       | green  |
| DOCDRIFT-07 | a living spec's evidence                                    | `scripts/verify-doc-paths.test.mjs` › "a living spec's evidence is read like a doc"                                                          | green  |
| DOCDRIFT-07 | the repository's own docs                                   | `scripts/verify-doc-paths.test.mjs` › "the check exits 0 over the repository and states what it read"                                        | green  |
| DOCDRIFT-09 | every selection `/init` offers                              | `scripts/prune-boundary.docs.test.mjs` › "every selection /init offers leaves docs that pass every documentation check"                      | green  |
| DOCDRIFT-09 | a header drawn inside a region                              | `scripts/prune-boundary.docs.test.mjs` › "a header or anchor that a prune removes is named"                                                  | green  |
| DOCDRIFT-09 | the catalog after an app's prune                            | `scripts/prune-boundary.docs.test.mjs` › "the generators run clean over what an app's prune leaves"                                          | green  |
| TOOLING-20  | a leak inside a region                                      | `packages/tooling/src/__tests__/prune-boundary.test.mjs` › "a leak inside a region of the pruned capability is no leak"                      | green  |
| TOOLING-20  | a leak inside a region of two choices                       | `packages/tooling/src/__tests__/prune-boundary.test.mjs` › "a leak inside a region whose condition names the pruned capability is no leak"   | green  |
| TOOLING-20  | four capabilities of this repository (sentry)               | `scripts/prune-boundary.sentry.test.mjs` › "pruning sentry of this repository leaves no dangling reference"                                  | green  |
| TOOLING-20  | four capabilities of this repository (supabase)             | `scripts/prune-boundary.supabase.test.mjs` › "pruning supabase of this repository leaves no dangling reference"                              | green  |
| TOOLING-20  | four capabilities of this repository (mobile-expo)          | `scripts/prune-boundary.mobile-expo.test.mjs` › "pruning mobile-expo of this repository leaves no dangling reference"                        | green  |
| TOOLING-20  | four capabilities of this repository (web-next)             | `scripts/prune-boundary.web-next.test.mjs` › "pruning web-next of this repository leaves no dangling reference"                              | green  |
| TMPL-01     | the templates of both apps                                  | `scripts/docs-generate.test.mjs` › "the screen-templates tables match the contracts"                                                         | green  |
| TMPL-01     | a prop the table does not know                              | `scripts/docs-generate.test.mjs` › "a stale generated table is named"                                                                        | green  |
| TMPL-01     | the apps it is given                                        | `scripts/docs-generate.test.mjs` › "the screen-templates generator reads only the apps it is given"                                          | green  |

## Gate

- `pnpm validate`: pending, the owner runs it.

## Not verified

- `pnpm validate`: not run by this session, which holds no gate slot; the owner runs it.
- The `MANIFEST-05` scenario "the plan of a preset" lists the gate steps of the unchosen capabilities of `mobile-only`: none of them owns a gate step, so the test reads the steps of a capability left out of a list of capabilities to keep (`sdd`) instead.
- The six spec headers were seen red in `scripts/prune-boundary.docs.test.mjs` before T5 (commit `039038cf`, run on its own); the test passes from `51ec847a` on.
