# Ticket flow — <project>

> Written by `process-intake` on <YYYY-MM-DD> from the source below. The core is
> `.claude/skills/ticket-flow/SKILL.md`, which projects never fork; this file is the project's
> layer, and every ticket skill reads it first. Change it through `process-intake`.

## Board adapter

- **Kind:** <`gh`, GitHub Issues | `mcp`, the connector | `scripts`, the project's own>
- **Board:** <the repository, database or project, with its link>
- **Source:** the board is the source of every open ticket, its content included; nothing in the
  repository writes or mirrors one. On a close, a drop or a release the architect records each
  closed or dropped ticket in docs/GENERAL_PLAN.md § Closed Ticket Catalog, in one pull request
  per close or release; the PO does no repository work.

| Operation | Command or tool call |
| --- | --- |
| create | `gh issue create --title "<title>" --body-file <file> --label ticket:backlog --label type:<type>` |
| read | `gh issue view <id> --comments` |
| move | `gh issue edit <id> --remove-label ticket:<from> --add-label ticket:<to>` |
| comment | `gh issue comment <id> --body-file <file>` |
| link | the pull request body names `Refs #<id>`, then `gh issue comment <id> --body "Branch <b>, PR <url>"` |
| read version | `gh issue view <id> --json milestone --jq .milestone.title`; for a version, `gh issue list --milestone "<version>" --state all` |
| set version | `gh issue edit <id> --milestone "<version>"` |

## States

| Core state | This project's name |
| --- | --- |
| Backlog | Backlog |
| Refinement | Refinement |
| Ready for dev | Ready for dev |
| In dev | In dev |
| Ready for QA | Ready for QA |
| In QA | In QA |
| Changes requested | Changes requested |
| Ready to merge | Ready to merge |
| Done | Done |
| Closed | Closed |
| Dropped | Dropped |
| Ready for prod | Ready for prod |
| In release | In release |
| Released | Released |

## Roles and sessions

| Role | Session | Area |
| --- | --- | --- |
| PO | <session name> | all |
| Architect | <session name> | all |
| Dev | <session name, one row per session> | <App, Web or Backend> |
| QA | <a new session per ticket, or one queue for an area whose checks hold an exclusive resource> | <the area it checks> |
| CI/CD | <session name> | every deploy target |
| Marketing lead | <session name, or none: a role not every project has> | the project's marketing; a product change goes to the PO as `request: <the change>` |

**Model, effort and lifetime per role:** <the defaults of `docs/model-selection.md` § Sessions, or
the project's own, one line per role that differs>

## Approvals

- **Specs:** <such as: SDD proposals, approved by the owner in the architect's session>
- **Pushing a branch and opening a pull request:** <dev does it | ask the owner first>
- **Merging into the default branch:** in one place, the architect's session, from its merge
  queue (`refine-ticket` § Merge queue). QA brings a ticket to Ready to merge and messages the
  architect `<id> ready to merge, PR #<n>`; it neither asks the owner nor merges. The owner
  approves each merge in the architect's session, or the architect merges without asking under
  the `low-risk` policy (§ Merge policy). A merge into the production branch is the CI/CD
  session's, on the owner's word.
- **Other:** <any approval the team names, and where it is given>

## Merge policy

- **Policy:** `delivery.mergePolicy` in `.agents/harness.config.json`
- **What each policy allows:** `manual`, the default, keeps a human in the loop: the architect
  asks the owner for every merge, in its own session. `low-risk` lets the architect merge,
  without asking, a pull request that meets every condition of `ticket-flow` rule 4 (Ready to
  merge into the default branch, at the head of the merge queue, its Risk line `Risk: none` or
  only passive files, and no irreversible step), and record that merge on the ticket; any other
  pull request waits for the owner, as under `manual`.
- **What no policy covers:** a merge into the production branch, a deploy, a production
  migration, a store submission and every other irreversible step stay the owner's word.
- **Bringing a branch current:** merge (always: QA once, before Ready to merge; the ticket's dev session every later time, in its own worktree, on the architect's `<id> bring current`; each pushes unforced)
- **Merge method:** <merge commit | squash | rebase>
- **Merge gate:** <the check the architect runs before each merge | none beyond `ticket-flow`
  § Ready to merge>

## Ticket identity

- **Id:** <`#123`, a GitHub issue | a key such as `PROJ-42` | the project's own shape>
- **Target version:** <the issue's milestone | the board field that holds it>
- **Types:** `feature`, `fix`, `tech`, `chore`, and `release` for a release ticket
- **Branch prefix:** <the ticket type, the default | the Conventional Commit type>

The branch check reads the block below: `idPattern`, a regular-expression source for one id,
matched whole; `branchTypes`, the prefixes a ticket branch may start with; and `slug`, `required`
or `optional`. These are the defaults: an id that is a number or a key such as `PROJ-42`, the
ticket types as prefixes, and a required slug. Keep one block, with all three fields.

```json ticket-identity
{
  "idPattern": "\\d+|[A-Z][A-Z0-9]*-\\d+",
  "branchTypes": ["feature", "fix", "tech", "chore"],
  "slug": "required"
}
```

## Branch check in CI

- **Runs in CI:** <no | yes, in the workflow <path>>
- When yes, every pull request into the default branch runs
  `pnpm verify:ticket-branch --branch "$HEAD_REF" --body "$PR_BODY"`, which reads the block of
  § Ticket identity; the release pull request into the production branch, whose head is the
  default branch, skips it.

## Deploy targets

<None: this project has no release stage, and a ticket closes after Done. Otherwise one row per
target, in the order a release runs them.>

| Target | Kind | Trigger | Order | Check | Rollback | Secrets in |
| --- | --- | --- | --- | --- | --- | --- |
| <name> | <host branch, CLI, OTA update, store build or migration push> | <what starts it> | <1 to n> | <how production is checked> | <how it is undone; a migration: forward fix only> | <the host or CI secret store> |

## Turns and sessions

- **Leads:** the PO and the architect<, and the Marketing lead>; each starts and archives only its
  own workers (`ticket-flow` § Roles)
- **Workers:** <the PO's: one per research or client request | none>; the architect's: the dev,
  QA and CI/CD sessions<; the Marketing lead's: one per piece>
- **Heavy gates and their budget:** `gateBudget` in `.agents/harness.config.json`, checked by
  `pnpm gate:budget`; a heavy gate runs on the architect's turn (`ticket-flow` rule 9)
- **Exclusive resources:** <none | one row per resource: its name, what counts as using it, and
  `<resource> free`, the line that releases it>
- **QA as one queue:** <none | the areas whose checks hold an exclusive resource>
- **Peer repositories:** <none | each repository the architect tells of a merged harness or
  architecture change>
- **Restarting a session:** <how a session reloads its configuration>, only while it is idle with
  no live work

## Branching model

- **Model:** <the default, a long-lived production branch | tags only>
- **Default branch:** <name>, deployed to <staging or preview>
- **Production branch:** `production`
- **Production tags:** <none, under the default | the tags `web-vX` and `app-vX` on the default
  branch, under tags only>
- **Mobile tag:** `app-vX.Y.Z`
- **Store track:** named by the owner for each release

The production branch is the one every ticket skill means by "the production branch the layer
names": `production`, the default, or the team's own name, such as `prod`. Under tags only there
is none: write `none`.

## Source

- <the link, read through <connector> on <YYYY-MM-DD> | pasted by <who> on <YYYY-MM-DD> | the
  core defaults, confirmed by the team on <YYYY-MM-DD>>
