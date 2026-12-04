# Verify report: leads-orchestration

> **Verified:** 2026-12-04 at `b8af7282`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| TICKET-40 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-40 | the leads are not named | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles do not name the leads is refused" | green |
| TICKET-40 | a lead may archive another | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles let a lead archive another is refused" | green |
| TICKET-40 | the Marketing role is dropped | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles table has no Marketing row is refused" | green |
| TICKET-40 | unpushed work behind a merged ticket | Not covered | not covered |
| TICKET-40 | another lead's sessions | Not covered | not covered |
| TICKET-41 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-41 | the request line is dropped | `scripts/verify-skills.test.mjs` › "a ticket-flow whose messages carry no request line from the Marketing lead is refused" | green |
| TICKET-41 | the other leads are dropped from the release line | `scripts/verify-skills.test.mjs` › "a ticket-flow whose release line tells no other lead is refused" | green |
| TICKET-41 | a product change asked of the architect | Not covered | not covered |
| TICKET-41 | a Marketing request that changes the product | Not covered | not covered |
| TICKET-41 | a release reaches production | Not covered | not covered |
| TICKET-42 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-42 | the rule is dropped | `scripts/verify-skills.test.mjs` › "a ticket-flow whose rules let a worker ask the owner is refused" | green |
| TICKET-42 | a step that would prompt | Not covered | not covered |
| TICKET-42 | a scope question from a dev session | Not covered | not covered |
| TICKET-42 | a choice a rule settles | Not covered | not covered |
| TICKET-43 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-43 | a turn line is dropped | `scripts/verify-skills.test.mjs` › "a ticket-flow whose messages name no gate release line is refused" | green |
| TICKET-43 | the architect has no turns section | `scripts/verify-skills.test.mjs` › "a refine-ticket without its turns and sessions section is refused" | green |
| TICKET-43 | turns granted and not started | Not covered | not covered |
| TICKET-43 | an exclusive resource held and idle | Not covered | not covered |
| TICKET-43 | a dev session about to validate and push | Not covered | not covered |
| TICKET-44 | one more gate with room | `scripts/gate-budget.test.mjs` › "one more gate may start when the available memory reaches the minimum" | green |
| TICKET-44 | one more gate without room | `scripts/gate-budget.test.mjs` › "a gate below the memory minimum is refused" | green |
| TICKET-44 | a lone gate on a full machine | `scripts/gate-budget.test.mjs` › "with no gate running, the memory minimum still applies" | green |
| TICKET-44 | the maximum | `scripts/gate-budget.test.mjs` › "a gate beyond the maximum is refused whatever the memory" | green |
| TICKET-44 | a push and the validation it spawns | `scripts/gate-budget.test.mjs` › "a push and the validation it runs count as one gate" | green |
| TICKET-44 | a validation whose parent link is lost | `scripts/gate-budget.test.mjs` › "a validation with no parent link to a push counts as a gate of its own" | green |
| TICKET-44 | another checkout's gate | `scripts/gate-budget.test.mjs` › "a gate of another checkout on the machine counts" | green |
| TICKET-44 | an unrelated process | `scripts/gate-budget.test.mjs` › "a process that matches no pattern is not counted" | green |
| TICKET-44 | no process list | `scripts/gate-budget.test.mjs` › "a process list that cannot be read is refused" | green |
| TICKET-44 | no gate budget | `scripts/gate-budget.test.mjs` › "the check over a harness config with no gate budget exits 1 and names it" | green |
| TICKET-44 | no harness config | `scripts/gate-budget.test.mjs` › "a harness config that is not there is refused, naming it" | green |
| TICKET-44 | a field out of range | `scripts/gate-budget.test.mjs` › "a budget field out of range is refused by its name" | green |
| TICKET-44 | a pattern that matches anything | `scripts/gate-budget.test.mjs` › "a command pattern that matches an empty line is refused" | green |
| TICKET-44 | what a verdict says | `scripts/gate-budget.test.mjs` › "a verdict states what it counted and what it does not cover" | green |
| TICKET-44 | the template's budget | `scripts/gate-budget.test.mjs` › "the template's budget allows one gate at a time and needs 4 GB free" | green |
| TICKET-44 | the template's heavy commands | `scripts/gate-budget.test.mjs` › "the template's budget matches a push, a validation run and an install" | green |
| TICKET-44 | the template's gate runs the tests | `scripts/gate-budget.test.mjs` › "the template's validate runs the tests of the budget and not the check" | green |
| TICKET-44 | the cases are blind | `scripts/gate-budget.test.mjs` › "the cases fail against a gate that finds nothing" | green |
| TICKET-45 | the template's harness config | `scripts/verify-harness-config.test.mjs` › "the template's harness config passes" | green |
| TICKET-45 | no gate budget | `scripts/verify-harness-config.test.mjs` › "a config with no gate budget passes" | green |
| TICKET-45 | a maximum that is not a whole number | `scripts/verify-harness-config.test.mjs` › "a gate budget whose maxGates is not a whole number is refused" | green |
| TICKET-45 | a memory minimum that is not a number | `scripts/verify-harness-config.test.mjs` › "a gate budget whose free memory is not a number is refused" | green |
| TICKET-45 | a budget with no commands | `scripts/verify-harness-config.test.mjs` › "a gate budget with no commands is refused" | green |
| TICKET-45 | a key the block does not declare | `scripts/verify-harness-config.test.mjs` › "a gate budget key the schema does not declare is refused" | green |
| TICKET-45 | a type the gate still does not read | `scripts/verify-harness-config.test.mjs` › "a schema type the gate does not read is refused" | green |
| TICKET-46 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-46 | the roles keep one QA session per area | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles do not let QA run in parallel is refused" | green |
| TICKET-46 | two tickets of a parallel area | Not covered | not covered |
| TICKET-46 | an area with one device | Not covered | not covered |
| TICKET-47 | two migrations with one number | Not covered | not covered |
| TICKET-48 | a harness change merges | Not covered | not covered |
| TICKET-48 | a product change merges | Not covered | not covered |
| TICKET-49 | the same defect in a second screen | Not covered | not covered |
| TICKET-50 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-50 | the template's section is gone | `scripts/verify-skills.test.mjs` › "a process template without the turns and sessions section is refused" | green |
| TICKET-50 | the intake never asks for the budget | `scripts/verify-skills.test.mjs` › "a process-intake whose mapping step names no gate budget is refused" | green |
| TICKET-11 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-11 | QA's hand-off sends no message | `scripts/verify-skills.test.mjs` › "a qa-ticket whose hand-off step names no ready to merge message is refused" | green |
| TICKET-11 | QA's hand-off step is gone | `scripts/verify-skills.test.mjs` › "a qa-ticket without its hand-off step is refused" | green |
| TICKET-11 | QA moves a ticket to Done | `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket to Done is refused" | green |
| TICKET-11 | QA moves a ticket back from Ready to merge | `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket back from Ready to merge is refused" | green |
| TICKET-11 | a decide step that never runs the report | `scripts/verify-skills.test.mjs` › "a qa-ticket whose decide step does not run report:doc-drift is refused" | green |
| TICKET-11 | a green branch behind its base | Not covered | not covered |
| TICKET-11 | a green branch with a doc behind | Not covered | not covered |
| TICKET-16 | a target fails its check | Not covered | not covered |
| TICKET-16 | Step 2 drops the relay | `scripts/verify-skills.test.mjs` › "a release-ticket whose owner's word step names no architect relay is refused" | green |
| TICKET-16 | the release step lets the session ask the owner | `scripts/verify-skills.test.mjs` › "a release-ticket whose release step lets the session ask the owner is refused" | green |
| TICKET-16 | the target step lets the session ask the owner | `scripts/verify-skills.test.mjs` › "a release-ticket whose target step lets the session ask the owner is refused" | green |
| TICKET-16 | the release's go | Not covered | not covered |
| TICKET-16 | a relayed go covers the release and no irreversible step | Not covered | not covered |
| TICKET-23 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-23 | QA's checkout is not detached | `scripts/verify-skills.test.mjs` › "a qa-ticket whose checkout step adds no detached worktree is refused" | green |
| TICKET-23 | QA's checkout step is gone | `scripts/verify-skills.test.mjs` › "a qa-ticket without its checkout step is refused" | green |
| TICKET-23 | QA's push does not name the ticket branch | `scripts/verify-skills.test.mjs` › "a qa-ticket whose decide step does not push HEAD to the ticket branch is refused" | green |
| TICKET-23 | QA's decide step is gone | `scripts/verify-skills.test.mjs` › "a qa-ticket without its decide step is refused" | green |
| TICKET-23 | what a finding says | `scripts/verify-skills.test.mjs` › "a checkout that is not detached is named with its file and section" | green |
| TICKET-23 | the dev worktree holds the branch | Not covered | not covered |
| TICKET-23 | the remote moved before QA's push | Not covered | not covered |
| TICKET-23 | QA hands a ticket over | Not covered | not covered |
| TICKET-25 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-25 | the architect has no merge queue | `scripts/verify-skills.test.mjs` › "a refine-ticket without its merge queue is refused" | green |
| TICKET-25 | two pull requests ready | Not covered | not covered |
| TICKET-25 | `low-risk`, and a pull request that names a risk | Not covered | not covered |
| TICKET-25 | `low-risk`, and a pull request that meets every condition | Not covered | not covered |
| TICKET-25 | the merge queue does not say which copy is read | `scripts/verify-skills.test.mjs` › "a refine-ticket whose merge queue does not read the policy from the default branch's copy is refused" | green |
| TICKET-25 | a pull request that sets its own policy to `low-risk` | Not covered | not covered |
| TICKET-25 | the merge queue says nothing about a relay | `scripts/verify-skills.test.mjs` › "a refine-ticket whose merge queue names no rule on a relay from another session is refused" | green |
| TICKET-32 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-32 | the contract has no Dropped state | `scripts/verify-skills.test.mjs` › "a ticket-flow whose states table has no Dropped row is refused" | green |
| TICKET-32 | the project layer has no Dropped state | `scripts/verify-skills.test.mjs` › "a process template whose states table has no Dropped row is refused" | green |
| TICKET-32 | the contract has no § Dropped | `scripts/verify-skills.test.mjs` › "a ticket-flow without its Dropped section is refused" | green |
| TICKET-32 | the drop record names no superseding ticket | `scripts/verify-skills.test.mjs` › "a ticket-flow whose Dropped section names no superseding ticket is refused" | green |
| TICKET-32 | the contract carries no drop line | `scripts/verify-skills.test.mjs` › "a ticket-flow whose messages name no dropped line is refused" | green |
| TICKET-32 | the PO has no drop step | `scripts/verify-skills.test.mjs` › "a po-ticket without its drop step is refused" | green |
| TICKET-32 | the PO's drop step sends no line | `scripts/verify-skills.test.mjs` › "a po-ticket whose drop step sends no dropped message is refused" | green |
| TICKET-32 | the architect has no drop step | `scripts/verify-skills.test.mjs` › "a refine-ticket without its drop step is refused" | green |
| TICKET-32 | the architect's drop step tells no session | `scripts/verify-skills.test.mjs` › "a refine-ticket whose drop step tells no session the ticket was dropped is refused" | green |
| TICKET-32 | the dev session does not stop | `scripts/verify-skills.test.mjs` › "a dev-ticket that does not stop on a dropped ticket is refused" | green |
| TICKET-32 | the QA session does not stop | `scripts/verify-skills.test.mjs` › "a qa-ticket that does not stop on a dropped ticket is refused" | green |
| TICKET-32 | a ticket superseded while in dev | Not covered | not covered |
| TICKET-32 | a worker finds a ticket superseded | Not covered | not covered |
| TICKET-32 | a merged ticket the client withdraws | Not covered | not covered |
| TICKET-32 | a dropped ticket aimed at the release's version | Not covered | not covered |
| TICKET-33 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-33 | the contract has no bring current line | `scripts/verify-skills.test.mjs` › "a ticket-flow whose messages name no bring current line is refused" | green |
| TICKET-33 | the contract has no current line | `scripts/verify-skills.test.mjs` › "a ticket-flow whose messages name no current line is refused" | green |
| TICKET-33 | the merge queue never asks the dev session | `scripts/verify-skills.test.mjs` › "a refine-ticket whose merge queue never asks the dev session to bring a pull request current is refused" | green |
| TICKET-33 | a conflict stays with the architect | `scripts/verify-skills.test.mjs` › "a refine-ticket whose merge queue does not send a code conflict back to the dev session is refused" | green |
| TICKET-33 | the dev session cannot bring its branch current | `scripts/verify-skills.test.mjs` › "a dev-ticket without its bring-current section is refused" | green |
| TICKET-33 | the dev session reports no head | `scripts/verify-skills.test.mjs` › "a dev-ticket whose bring-current section reports no current line is refused" | green |
| TICKET-33 | QA waits for a later bring-current | `scripts/verify-skills.test.mjs` › "a qa-ticket that waits for a later bring current is refused" | green |
| TICKET-33 | another merge landed first | Not covered | not covered |
| TICKET-33 | a merge that brings a code conflict | Not covered | not covered |
| TICKET-33 | a hotfix behind the production branch at its release | Not covered | not covered |
| TICKET-36 | the skills of the repository | `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass" | green |
| TICKET-36 | rule 6 drops the relay | `scripts/verify-skills.test.mjs` › "a ticket-flow whose approval rule names no lead relay is refused" | green |
| TICKET-36 | a relay that carries the owner's word, its time and its question | Not covered | not covered |
| TICKET-36 | a relay that goes beyond its question | Not covered | not covered |
| TICKET-36 | a relay from another session | Not covered | not covered |
| TICKET-37 | a ticket-flow with no message-cost rule | `scripts/verify-skills.test.mjs` › "a ticket-flow whose rules drop the message-cost rule is refused" | green |
| TICKET-37 | a ticket-flow whose roles name no model selection | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles name no model selection is refused" | green |

## Gate

- `ATL_TEMPLATE_SELF=1 pnpm validate` at `d93c9856`, 2026-12-04: exit 0, PASS, the 80 steps of
  `.agents/contracts/gates.json`, profile standard, in 715.5 s. An earlier run at `0664ea6b` stopped
  at step 4, `no-force:test`, on a wall-clock bound the machine missed under load; that test is
  not this change's, and the rerun passed it.
- Test first: each task's new tests ran red before its code. T1 the five new cases of
  `scripts/verify-harness-config.test.mjs`; T2 `scripts/gate-budget.test.mjs` before
  `scripts/gate-budget.mjs`; T3 two refusals, T4 one, T5 one, T6 the renamed lead-relay refusal,
  T7 two, T8 five, T9 one, T12 two and T18 four, all in `scripts/verify-skills.test.mjs`. T18's
  four were "a ticket-flow whose roles do not name the leads is refused", "a ticket-flow whose
  release line tells no other lead is refused" and the two release-ticket refusals of a step that
  lets the session ask the owner: of 127 tests, 5 failed, the four new cases and the meta case
  that every case fails against a gate that finds nothing; all 127 passed once the contract held
  them.
- Targeted checks on `b8af7282`, each run on its own, with its exit code:
  - `pnpm verify:skills:test`: exit 0, 127 pass. There is no `verify:skills` script: the check
    runs inside that test, over the repository, and `node scripts/verify-skills.mjs` exits 0.
  - `pnpm verify:skill-neutrality`: exit 0. `pnpm verify:skill-frontmatter`: exit 0.
  - `pnpm verify:harness-config`: exit 0. `pnpm verify:harness-config:test`: exit 0, 83 pass.
  - `pnpm gate:budget:test`: exit 0, 24 pass.
  - `pnpm verify:ticket-branch:test`: exit 0, 50 pass.
  - `pnpm reap:test`: exit 0, 129 pass. `pnpm gate:test`: exit 0, 4 pass.
  - `pnpm verify:maps`: exit 0. `pnpm verify:manifest:coverage`: exit 0. `pnpm verify:english`:
    exit 0.
  - `pnpm verify:doc-paths`: exit 0. `pnpm report:doc-drift`: exit 0, 0 of 21 docs behind, after
    T20 moved eight Verified lines. `pnpm docs:generate:check`: exit 0, after T21.
  - `pnpm verify:specs`: exit 1 before the archive, 7 problems, all in TICKET-33 and TICKET-36 of
    the living spec, whose old tests this change removes or renames and whose text the archive
    replaces. `pnpm report:spec-drift`: exit 1 before the archive, harness/ticket-flow behind
    until the archive moves its Verified line. After the archive, on the archive commit's tree:
    `pnpm verify:specs` exit 0, 18 living specs, 0 open changes and 285 cited test files;
    `pnpm report:spec-drift` exit 0, 0 of 18 specs behind; `pnpm verify:doc-paths` exit 0.
  - `eslint` over the 8 touched `.mjs` files: exit 0. `prettier --check` over the 39 touched
    files: exit 1, on `scripts/agent-harness/reaper/plan.mjs` only, whose 7 hunks are on `main`
    already; this change adds one `export` there and no hunk.

## Parity with Certifipago

Certifipago merged its three-leads model in #1024 (`f201a0c29`) while this change was in apply;
it was read through its git objects only, and its portable contracts were taken where they fit the
owner's approved proposal (T18). Its verify report claims no sentence identical to the template's.

| Where | This template | Certifipago at `f201a0c29` | Why it differs |
| ----- | ------------- | -------------------------- | -------------- |
| The leads | `ticket-flow` § Roles: `Three roles are leads`, the Marketing lead optional; held by the check | its § Roles names the leads as the PO, the architect and the lead of each independent area; held by its check | the owner's model names three leads, the Marketing lead a role `process-intake` offers; the refusal was taken (T18) |
| A lead archiving another | `No lead archives another lead`, held | the same sentence, held | none: converged, and the test takes its title |
| The product-change line | `request: <the change>`, from the Marketing lead, or the architect for one asked of it, to the PO | `<id> product change`, from any lead or session to the PO, the request quoted on a ticket | TICKET-41 of the approved proposal names `request: <the change>`; the architect's route was taken (T18) |
| Production news | `architect to the PO and every other lead`, held | the same words, held | none: converged (T18) |
| The CI/CD session and the owner | `release-ticket` Steps 2 and 3: `asks the owner nothing on its own screen`, held in both | `Ask the owner nothing in this session`, held in both | the template's wording matches its rule 10; the two refusals were taken (T18) |
| The roles table | a Marketing row | an Independent area row, led by a lead of its own | the approved model: Marketing is the optional third lead |
| Bringing a queued branch current | the ticket's dev session, on `<id> bring current`, replying `<id> current <sha>` | its architect merges the base into the branch itself | the owner's decision 2 and Q1 |
| The gate budget | `gateBudget` in `.agents/harness.config.json`, declared in the schema, no `hookRun` | a `json gate-budget` block of its project layer, with `hookRun` | the owner's decision 1; the template has no pre-push hook |
| A colliding migration number | back to the dev session as `<id> changes requested`; the architect never renumbers it | the pull request "takes the next free number before it merges", naming no session | the owner's decision 3 |
| A worker and the owner | rule 10, apart from rule 6, a permission prompt included | its rule 6, a worker asks its lead | the owner's decision 4; the same rule, numbered apart |
| Pattern findings | `refine-ticket` Step 7 as #1020 worded it | the same | the owner's decision 5: none |
| The project layer | none: `process-intake` asks for the leads, the turns and the sessions | `docs/process/ticket-flow.md`, with its session names, domains, approvals and the model of each lead | the template has no project layer |
| Requirement numbers | TICKET-40, 41, 42, 43 and 16 | TICKET-36, 37 and 38 added; 27, 32 and 33 modified | each spec numbers its own; doc-drift took TICKET-39 here |

The ledger rows are in `docs/INIT_AND_HARNESS_PLAN.md`: Certifipago → template for #1020 and for
#1024, both closed by this change, and template → Certifipago for what is still apart, open for the
Arquitecto.

## Not verified

- TICKET-40, "unpushed work behind a merged ticket": the rule is a procedure a lead session follows; no runner drives a session
- TICKET-40, "another lead's sessions": the rule is a procedure a lead session follows; no runner drives a session
- TICKET-41, "a product change asked of the architect": the rule is a procedure lead sessions follow; no runner drives a session
- TICKET-41, "a Marketing request that changes the product": the rule is a procedure lead sessions follow; no runner drives a session
- TICKET-41, "a release reaches production": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-42, "a step that would prompt": the rule is a procedure a worker session follows; no runner drives a session
- TICKET-42, "a scope question from a dev session": the rule is a procedure the dev, architect and PO sessions follow; no runner drives a session
- TICKET-42, "a choice a rule settles": the rule is a procedure a lead session follows; no runner drives a session
- TICKET-43, "turns granted and not started": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-43, "an exclusive resource held and idle": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-43, "a dev session about to validate and push": the rule is a procedure a worker session follows; no runner drives a session
- TICKET-46, "two tickets of a parallel area": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-46, "an area with one device": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-47, "two migrations with one number": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-48, "a harness change merges": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-48, "a product change merges": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-49, "the same defect in a second screen": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-11, "a green branch behind its base": the rule is a procedure a QA session follows; no runner drives a session
- TICKET-11, "a green branch with a doc behind": the rule is a procedure a QA session follows; no runner drives a session, and the report's own cases are DOCDRIFT-04
- TICKET-16, "a target fails its check": the rule is a procedure a CI/CD session follows; no runner drives a session or a deploy
- TICKET-16, "the release's go": the rule is a procedure the CI/CD and architect sessions follow; no runner drives a session
- TICKET-16, "a relayed go covers the release and no irreversible step": the rule is a procedure a CI/CD session follows; no runner drives a session
- TICKET-23, "the dev worktree holds the branch": the rule is a procedure a QA session follows; no runner drives a session, and the structural check only proves the step names `--detach`
- TICKET-23, "the remote moved before QA's push": the rule is a procedure a QA session follows; no runner drives a session or a remote
- TICKET-23, "QA hands a ticket over": the rule is a procedure a QA session follows; no runner drives a session
- TICKET-25, "two pull requests ready": the rule is a procedure the architect and dev sessions follow; no runner drives a session, and the structural check only proves the section exists
- TICKET-25, "`low-risk`, and a pull request that names a risk": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-25, "`low-risk`, and a pull request that meets every condition": the rule is a procedure an architect session follows; no runner drives a session
- TICKET-25, "a pull request that sets its own policy to `low-risk`": the rule is a procedure an architect session follows; no runner drives a session, and the structural check only proves the merge queue says which copy it reads
- TICKET-32, "a ticket superseded while in dev": the rule is a procedure the PO, architect and dev sessions follow; no runner drives a session
- TICKET-32, "a worker finds a ticket superseded": the rule is a procedure the dev, architect and PO sessions follow; no runner drives a session
- TICKET-32, "a merged ticket the client withdraws": the rule is a procedure a PO session follows; no runner drives a session
- TICKET-32, "a dropped ticket aimed at the release's version": the rule is a procedure an architect session follows; no runner drives a session, and no gate reads the board
- TICKET-33, "another merge landed first": the rule is a procedure the architect and dev sessions follow; no runner drives a session
- TICKET-33, "a merge that brings a code conflict": the rule is a procedure the architect and dev sessions follow; no runner drives a session
- TICKET-33, "a hotfix behind the production branch at its release": the rule is a procedure the architect and dev sessions follow; no runner drives a session
- TICKET-36, "a relay that carries the owner's word, its time and its question": the rule is a procedure the architect and CI/CD sessions follow; no runner drives a session
- TICKET-36, "a relay that goes beyond its question": the rule is a procedure a CI/CD session follows; no runner drives a session
- TICKET-36, "a relay from another session": the rule is a procedure a CI/CD session follows; no runner drives a session
- `pnpm validate`: not run, as the brief asked; the session runs it after its gate turn.
- Evidence citations of the living spec outside the requirements this change adds or modifies
  were moved with the code, not re-read against it: before this change some `scripts/verify-skills.mjs`
  citations already sat about twenty lines from the code they name (TICKET-22's, corrected here,
  was one). A `sync harness/ticket-flow` re-reads them.
- Certifipago's ticket-skill evals, its `.agents` skills mirror and its project-layer edits have no
  template counterpart and were not ported.
