---
name: ticket-flow
description: >
  The contract of the ticket flow, read first by every role: the board operations and the
  adapter that performs them, the fourteen states and who moves each one, the architect as
  dispatcher, the one-line messages between sessions, the roles, the rules every role follows,
  a ticket's identity, target version and contents, the Ready to merge conditions and the
  release stage. The ticket is the only carrier of context between sessions.
  USE WHEN: a session plays a role of the ticket flow (PO, architect, dev, QA, CI/CD, Marketing
  lead); "a ticket
  moved", "<id> new", "<id> ready for dev", "<id> ready for QA", "<id> changes requested",
  "<id> merged", "<id> dropped", "<release-id> ready for prod"; "which state does this ticket go
  to", "how do the sessions hand work over"; and before loading any role's skill.
  DO NOT USE: a change one session makes with no ticket behind it (use `sdd` or the scaffolding
  skills of the router), or setting up a project's process (use `process-intake`).
---

# Ticket flow — the contract every role reads first

<!-- region sdd -->

Long-lived lead sessions work one product: the PO, the architect and, when the project has one,
the Marketing lead. Each lead starts its own workers; the architect's are the dev and QA sessions
of each area and a CI/CD session. The **ticket is the only carrier of context**: a message between sessions
says which ticket moved and to which state, and every requirement, decision, file list, question
and answer lives on the ticket. Each role's procedure is a skill of its own (§ Roles) that reads
this one first and never restates it. The requirements behind it are the living spec
harness/ticket-flow, in `openspec/specs/harness/ticket-flow/spec.md`.

<!-- endregion sdd -->

---

## Pre-flight

Every role runs this before it touches a ticket:

1. Read the project layer, docs/process/ticket-flow.md: the board adapter, the state names, the
   roles and the sessions that fill them, the approvals, the merge policy, the ticket identity,
   the deploy targets, the turns and sessions, and the branching model, with the production
   branch it names.
2. No such file, or one that names no board adapter → **stop** and say: "This project has no
   ticket flow yet: run `process-intake`." Never invent a board, a label or a state.
3. Find the role this session plays in that file. A session plays one role.
4. Load the skill of that role (§ Roles) and follow it.

---

## Board operations

The skills speak only in these seven operations. The project layer names the adapter that
performs them: its kind, and for each operation the command or tool call.

**The board is the source of every open ticket**, its content included: the requirement, the
acceptance criteria, the state, the target version, the plan and every comment. Nothing in the
repository writes or mirrors an open ticket. The general plan records a ticket only once it is
closed or dropped, in its § Closed Ticket Catalog, which the architect writes (`refine-ticket`
§ Record the closed tickets); read an open ticket on the board.

| Operation | What it does | GitHub Issues, through `gh` |
| --- | --- | --- |
| create | Creates a ticket from `ticket.template.md` or `release.template.md`, in its first state, with its type | `gh issue create --title "<title>" --body-file <file> --label ticket:backlog --label type:<type>` |
| read | Reads a ticket: its body and every comment | `gh issue view <id> --comments` |
| move | Moves a ticket from one state to the next | `gh issue edit <id> --remove-label ticket:<from> --add-label ticket:<to>` |
| comment | Adds a question, an answer, a plan or a link to evidence | `gh issue comment <id> --body-file <file>` |
| link | Links a branch or a pull request to the ticket | the pull request body names `Refs #<id>`, then `gh issue comment <id> --body "Branch <b>, PR <url>"` |
| read version | Reads a ticket's target version, or every ticket that targets a version | `gh issue view <id> --json milestone --jq .milestone.title`; for a version, `gh issue list --milestone "<version>" --state all` |
| set version | Sets or moves a ticket's target version (§ Target version) | `gh issue edit <id> --milestone "<version>"`, the milestone created once with `gh api repos/{owner}/{repo}/milestones -f title="<version>"` |

The three kinds of adapter:

- **(a) `gh`, GitHub Issues** — the template's default, mapped above. A ticket is an issue, a
  state is a `ticket:<state>` label (§ States and transitions), the type is a `type:<type>` label,
  a comment is an issue comment, and the target version is the issue's milestone: a release
  version is a milestone, and its release ticket lists the milestone's issues. An issue with no
  milestone has no target version, and that stops it in Refinement (§ Target version). The pull request
  links the issue with `Refs #<id>`, never `Closes`, so the merge does not close it: the
  architect does, at Closed, with `gh issue close <id>`, and at Dropped with
  `gh issue close <id> --reason "not planned"`.
- **(b) an MCP connector** — Notion, Jira or Linear. The project layer names the tool call each
  operation maps to.
- **(c) the project's own scripts** — the project layer names the command each operation runs.
  A project may, for example, drive a Notion database through its own board client and a gate
  that checks the board config, with the state and the target version in two of its fields; the
  template ships no script adapter.

A `move` makes only a transition of the table below, and only one the session's role may make.

---

## States and transitions

The project layer maps its own state names onto these.

| State | Entered by | Then the notifier tells | GitHub label |
| --- | --- | --- | --- |
| Backlog | PO creates the ticket | Architect: `<id> new` | `ticket:backlog` |
| Refinement | Architect takes it; a release ticket is created here | none (the owner approves the specs in the architect's session when the spec mechanism requires it) | `ticket:refinement` |
| Ready for dev | Architect: plan done, target version set, every ticket it depends on Done, no reserved file held by a ticket in flight | the assigned dev session: `<id> ready for dev` | `ticket:ready-for-dev` |
| In dev | Dev picks it up, or picks it up again after Changes requested | none | `ticket:in-dev` |
| Ready for QA | Dev: build and tests done | Architect, then the architect tells a QA session of the area: `<id> ready for QA, branch <b>` | `ticket:ready-for-qa` |
| In QA | QA picks it up | none | `ticket:in-qa` |
| Changes requested | QA, with a comment, from In QA; or the architect, with a comment, from Ready to merge on a conflict the dev session met while bringing the branch current, or a red check on the head it reported | Architect, then the architect tells the dev session: `<id> changes requested`; after its own move, the architect tells the dev session directly | `ticket:changes-requested` |
| Ready to merge | QA: checks passed and § Ready to merge met; QA asks no one and merges nothing | Architect: `<id> ready to merge, PR #<n>`, and the architect queues it; for a hotfix into the production branch, `<id> ready to merge, hotfix` | `ticket:ready-to-merge` |
| Done | Architect: merges it from its merge queue, on the owner's word or under the `low-risk` policy (rule 4); for a hotfix, CI/CD merges it into the production branch as its release's deploy step | QA and the dev session: `<id> merged`, sent by the architect; for a hotfix, CI/CD tells the architect, and the architect tells them | `ticket:done` |
| Closed | Architect: after Done when the project declares no deploy target, or once the release that lists the ticket is Released | the PO and every other lead: `<id> closed`; the architect records it in the general plan's closed ticket catalog | `ticket:closed` |
| Dropped | Architect, on the PO's `<id> dropped`: a ticket closed without delivery, from any state from Backlog to Ready to merge while its pull request is unmerged (§ Dropped) | the ticket's dev and QA sessions, when it reached them: `<id> dropped`, sent by the architect; the architect records it in the catalog's dropped tickets | `ticket:dropped` |
| Ready for prod | Architect: a release ticket whose tickets are Done, or a hotfix at Ready to merge, § Release stage met | the CI/CD session: `<release-id> ready for prod` | `ticket:ready-for-prod` |
| In release | CI/CD, on the owner's word | none (it runs each deploy target the release touches, in order) | `ticket:in-release` |
| Released | CI/CD, after checking production | Architect: `<release-id> released`; the architect closes the tickets it lists, records them in the general plan's closed ticket catalog, and tells the PO and every other lead `<release-id> released` | `ticket:released` |

A failed deploy target sends the release ticket back to Refinement, with a comment. No other
transition exists.

---

## Dropped

A ticket that closes without being delivered, such as one another ticket superseded or one the
client withdrew, ends in Dropped, never in Closed: Closed means delivered.

- **Who decides, who moves it.** Scope is the PO's (rule 1), so the PO decides every drop: a
  client's withdrawal reaches the flow through it, and a lead that finds a ticket superseded, a
  duplicate or one another ticket's plan covers, proposes the drop on the ticket and asks the PO
  `<id> question`; a worker that finds one proposes it on the ticket and asks its lead (rule 10).
  The PO comments the drop record and messages the architect `<id> dropped`; the
  architect makes the move (`refine-ticket` § Drop a ticket).
- **From which states.** Any state from Backlog to Ready to merge, while its pull request is
  unmerged; a hotfix only before Ready to merge, since from there a release ticket of its own
  lists it. Never from Done or later, since a merged ticket is delivered and undoing it is a new
  ticket, and never a release ticket.
- **The drop record**, a comment on the ticket the PO writes before its message:

  ```text
  Dropped: <the reason, in one line; the client's words verbatim and dated when the client withdrew it>
  Superseded by: <the id of the ticket that replaces it> | none
  ```

- **What the move does.** The architect closes the ticket's open pull request unmerged and takes
  it out of the merge queue, re-plans every ticket that depends on it, and messages its dev and QA
  sessions `<id> dropped`; each removes its worktree, and the branch stays as a record. Dropped is
  not in flight, so the files it reserved are free again.
- **Its target version stays**, as a record, and no release lists it (§ Release stage).
- **The catalog records it apart**: a row of the dropped tickets in the general plan's § Closed
  Ticket Catalog, with its reason and the ticket that superseded it, never among the delivered
  ones (`refine-ticket` § Record the closed tickets).

---

## The architect dispatches

Every "ready" state reaches the next session through the architect: dev tells the architect, the
architect tells QA; QA tells the architect, the architect tells dev or the CI/CD session. The
architect also sets the merge order and keeps the merge queue: it asks the owner for each merge,
in its own session (rule 6), or merges without asking under the `low-risk` policy (rule 4), one
pull request at a time (`refine-ticket` § Merge queue). QA brings a pull request current once,
before Ready to merge; every later time the architect decides it and the ticket's dev session
does it, in its own worktree, which holds the branch: on `<id> bring current` it merges the base,
pushes unforced and replies `<id> current <sha>`, and a code conflict goes back to it through
Changes requested. It groups Done tickets into releases,
closes and drops tickets, and records each closed or dropped ticket in the general plan's closed
ticket catalog, in a pull request of its own that it queues, keeps current and merges like the
others. QA asks the owner nothing and merges nothing. The one merge that is not the
architect's is a hotfix's into the production branch: the CI/CD session runs it as the deploy
step of the hotfix's release.

---

## Messages

A message between sessions is one line of the table below: the ticket id, the event and, when
the next session needs it, the branch; the lines of a turn (rule 9) are shorter. It carries no
requirement, decision or file list: those live on the ticket. `<id>` in a turn's line is the
ticket, the release or the piece the turn is for.

| Line | From, to |
| --- | --- |
| `request: <the change>` | the Marketing lead, or the architect for one asked of it, to the PO: a change to what the product does or says, which the PO writes as a ticket; never from the Marketing lead to the architect |
| `<id> new` | PO to architect, and to the Marketing lead when the ticket came from its request |
| `<id> ready for dev` | architect to the dev session |
| `<id> ready for QA, branch <b>` | dev to architect, then architect to a QA session of the area, or to its one queue |
| `<id> changes requested` | QA to architect, then architect to the dev session; or the dev session to architect, on a conflict it met while bringing the branch current, then architect to the dev session once the ticket is moved; or architect to the dev session, on a red check of the head it reported |
| `<id> ready to merge, PR #<n>` | QA to architect: Ready to merge into the default branch, for the merge queue |
| `<id> bring current` | architect to the ticket's dev session: merge the base into the queued branch and push it; it grants the push's gate turn (rule 9) |
| `<id> current <sha>` | the dev session to architect: the head it pushed, current with its base; it releases the turn |
| `<id> ready to merge, hotfix` | QA to architect: a hotfix at Ready to merge into the production branch, left there for its release |
| `<id> merged` | architect to the ticket's QA and dev sessions; for a hotfix, CI/CD to architect, then architect to them |
| `<id> closed` | architect to the PO and every other lead |
| `<id> dropped` | PO to architect, the drop record on the ticket (§ Dropped); then architect to the ticket's dev and QA sessions, once it is in Dropped |
| `<id> question` | a worker to the lead that started it (rule 10); a lead to the lead or the worker that owns the answer: the PO for scope, the architect for the plan, a dev session for its build |
| `<id> scope changed` | PO to architect |
| `<id> version change` | architect to PO: a target version proposed on the ticket, a move or the first one of a ticket that has none |
| `<id> version set` | PO to architect: the move confirmed and set |
| `<release-id> check on staging` | architect to the QA of each area the release touches |
| `<release-id> staging checked` | QA to architect |
| `<release-id> ready for prod` | architect to the CI/CD session |
| `<release-id> <target> failed` | CI/CD to architect |
| `<release-id> released` | CI/CD to architect, then architect to the PO and every other lead |
| `<id> gate turn?` | any session, a lead or a worker, to the architect: it is about to start a heavy gate (rule 9) |
| `<id> <resource> turn?` | any session to the architect: it is about to use an exclusive resource the layer names |
| `go <n>` | architect to that session: the turn it asked for; `<n>` is the pull request, or the id while it has none |
| `gate free` | the holder to the architect: its gate turn is released |
| `<resource> free` | the holder to the architect: its turn on the resource is released |

A question is asked on the ticket first (`comment`), then announced with its one line; the answer
goes back into the ticket. A message reaches a session through whatever the runtime offers.

One message carries more than a line: the architect's note to each peer repository the project
layer lists, when a merged change touches the harness or the architecture. It names the pull
request, the merge commit and what the peer has to do (`refine-ticket` Step 6); a change that
touches neither sends none.

---

## Roles

A project declares in its layer which roles exist and which session fills each. More than one
session may fill a dev role, and a QA role: several QA sessions check one area's tickets at once,
each ticket in a QA session of its own, except in an area whose checks hold an exclusive resource
the layer names (its § Turns and sessions), whose QA is one queue. Merges stay serialized
(§ Ready to merge), and no session checks a ticket it built (rule 5). The model, effort and
lifetime of each role start from `docs/model-selection.md` § Sessions.

**Leads and workers.** Three roles are leads, long-lived sessions: the PO, the architect and, in
a project whose layer names one, the Marketing lead, a role `process-intake` offers and not every
project has. Each lead talks to the owner directly, about its own domain only, one question at a
time, and keeps its memory in files and on the board. Each starts and archives only its own
workers: the PO an optional worker per research or client request, the architect the dev, QA and
CI/CD sessions, the Marketing lead one worker per piece. No lead archives another lead, a session
the owner opened or a session of another project.

- A lead gives each ticket, release, request or piece a new worker. It reuses an idle one only
  when a new one cannot be started, and renames it at once to the work it takes.
- Before archiving a worker, its lead reads the worker's last report and checks its worktree for
  uncommitted or unpushed work, and archives it only when neither leaves work pending.
- A lead restarts a worker to load new configuration only while it is idle with no live work, by
  the means the project layer states (§ Turns and sessions).

| Role | Responsibility | Skill |
| --- | --- | --- |
| PO | Lead. Turns a client requirement into a ticket, quoting the client verbatim; owns scope, and every change of scope goes through it, a drop included; keeps the scope and the board, and does no repository work; may start a worker per research or client request | `po-ticket` |
| Architect | Lead. Refines a ticket into specs and a technical plan (areas, subtasks, reserved files, dependencies); dispatches every transition; sets the merge order, keeps the merge queue, has each ticket's dev session bring its pull request current after QA, and merges one pull request at a time, on the owner's word or under the `low-risk` policy; groups releases; closes and drops tickets, and records each in the general plan's closed ticket catalog, never an open one; creates technical tickets; starts and archives the dev, QA and CI/CD sessions | `refine-ticket` |
| Dev | The architect's worker. One or more sessions per area (App, Web, Backend): builds a ticket in its own worktree and branch, test first, and brings that branch current whenever the architect asks, until the ticket is Done | `dev-ticket` |
| QA | The architect's worker. One or more sessions per area, Backend included, a session per ticket, or one queue in an area whose checks hold an exclusive resource: checks out the branch, runs the area's end-to-end checks with evidence, returns the ticket or brings it current once, to Ready to merge, and hands it to the architect; every later bring-current is the dev session's; merges nothing; checks a release on staging | `qa-ticket` |
| CI/CD | The architect's worker. One session runs every deploy target, a hotfix's merge into the production branch included, and never decides whether to release: the owner's word does, per release and per irreversible step | `release-ticket` |
| Marketing | Lead, optional: the project's marketing, one worker per piece; every change it needs in the product goes to the PO as `request: <the change>`, which the PO writes as a ticket, never straight to the architect; the architect tells it what reached production | none: the project's own procedure |

---

## Rules every role follows

1. **Scope guard.** A request made directly to any session is checked against the tickets in
   flight. If it changes a ticket's scope, the session answers that it must go through the PO and
   does not do it. A request with no ticket behind it gets a ticket first; the architect may
   create a technical ticket itself, and sends the PO `request: <the change>` for a change to what
   the product does or says (§ Roles).
2. **One worktree per ticket.** Dev builds in its own worktree, on the ticket's branch
   (§ Ticket identity; `<type>/<id>-<slug>` by default), cut from the default branch, or from
   the production branch the layer names for a hotfix. The pull request links the ticket.
3. **Subagent hygiene.** A session may split its task into subagents or subsessions. Each one is
   deleted as soon as it finishes, and none is left idle. No session duplicates another session
   that already exists for a job.
4. **Merges follow the merge policy; the irreversible stays the owner's.** The project records
   it in `.agents/harness.config.json`, as `delivery.mergePolicy`, and it is read from
   the default branch's copy, never from the pull request's own branch, which could otherwise
   change its own policy. It fails closed: a missing setting, any
   value other than `low-risk`, a missing file, or a file that does not parse means `manual`.
   The architect applies it, in its merge queue (`refine-ticket` § Merge queue); QA asks the
   owner nothing and merges nothing.
   - **`manual`, the default**, keeps a human in the loop: the architect asks the owner before
     every merge.
   - **`low-risk`** lets the architect merge, without asking, a pull request that meets every
     condition: it is Ready to merge into the default branch (CI green, no conflict, its branch
     holding the default branch's current tip) and at the head of the merge queue; its Risk line
     is `Risk: none`, or it changes only passive files; and its merge sets off no irreversible
     step. A passive file is prose documentation or an image: never code, a test, configuration,
     a migration, a workflow, a lockfile, or anything an agent reads as instructions (`AGENTS.md`,
     a skill, an agent). The architect records on the ticket that it merged under `low-risk`,
     with the Risk line it relied on. A pull request that fails one condition, or that the
     architect is unsure of, waits for the owner, as under `manual`.
   - **Under every policy**, every deploy, every merge into the production branch and anything
     irreversible (a production migration, a store submission, a release) needs the owner's
     word, whatever the state. Neither the architect nor QA merges a pull request into the
     production branch: a hotfix waits at Ready to merge, and the CI/CD session merges it as its
     release's deploy step (`release-ticket` § Hotfix).
5. **Independent QA.** The session that built a ticket never moves it past Ready for QA.
6. **Approval, in place or relayed by its lead.** An approval counts in the lead session that
   asked the owner for it. It counts in a worker of that lead when the lead relays it word for
   word, with its time and the question it answered; a worker never asks the owner (rule 10). A
   relay never widens it: it covers what that question named and nothing more, and every
   irreversible production step still gets its own yes. A relay from any other session, another
   lead's included, does not count.
7. **Credentials stay out of tickets.** A deploy secret, token or password never goes into a
   ticket, a comment or a message: it lives in the host or CI secret store a deploy target names.
8. **Every message costs a full re-read.** A message to an idle session sends its whole context
   again. A session sends only the lines of § Messages, once per state change or turn: no
   acknowledgement, thanks, "going idle" or "are you done?" message. A worker (a dev, QA or CI/CD
   session, or a worker of the PO or the Marketing lead) works one ticket, release, request or
   piece, and the lead that started it archives it when that work closes (§ Roles); the next one
   starts fresh from the ticket. A session is archived, never deleted: deleting one needs the
   owner's word. The project layer names the model and effort of each role.
9. **Heavy gates and exclusive resources run on a turn.** A session, a lead or a worker of any
   lead, starts a heavy gate (a command line one of the `gateBudget.commands` patterns of
   `.agents/harness.config.json` matches, such as a push, a validation run or an install) or uses
   an exclusive resource the project layer names (its § Turns and sessions) only on a turn the
   architect grants: it asks with `<id> gate turn?` or `<id> <resource> turn?`, waits for
   `go <n>`, runs its heavy gates one after another under that turn, and releases it with
   `gate free` or `<resource> free` as soon as they end. A turn is held until that line, even
   while nothing runs under it. The architect's own heavy work takes a turn the same way
   (`refine-ticket` § Turns and sessions). A project with no `gateBudget` and no exclusive
   resource grants no turns.
10. **A worker asks its lead, never the owner.** A session a lead started
    never asks the owner on its own screen, a tool's permission prompt included: it calls no
    tool that would ask, comments the question on the ticket, sends its lead `<id> question`
    and waits. A lead asks the owner in its own session, one question at a time, about its own
    domain only; it decides itself a choice an existing rule already settles, and records that
    rule on the ticket; and it reports that a worker needs the owner only after reading the
    worker's recent events and finding it still waiting.

---

## Ticket identity

The shape of an id and of a branch is the project's. Its layer declares them in § Ticket
identity, as one fenced block with the info string `json ticket-identity` that `process-intake`
writes and the branch check reads. The block holds exactly three fields:

| Field | What it holds | Default |
| --- | --- | --- |
| `idPattern` | a regular-expression source for one id, matched whole | a number (`123`) or an upper-case key, a hyphen and a number (`PROJ-42`) |
| `branchTypes` | the prefixes a ticket branch may start with | `feature`, `fix`, `tech`, `chore` |
| `slug` | `required` or `optional` | `required` |

A layer with no block keeps every default; a malformed block is a finding of the branch check,
never a silent default.

- **Id** — as the board writes it, of the shape `idPattern` matches: by default a number (a
  GitHub issue, `123`, written `#123`) or a key (`PROJ-42`).
- **Type** — the ticket type: `feature`, `fix`, `tech` or `chore`; `release` for a release
  ticket, which has no branch of its own.
- **Branch** — `<type>/<id>-<slug>`, or `<type>/<id>` when the slug is optional; the slug
  lower-case kebab: `feature/123-add-sign-in`, `fix/PROJ-42-null-total`. The prefix is one of the
  layer's `branchTypes`: the ticket type by default, or the Conventional Commit type of the table
  below when the layer says so. A layer may, for example, use ids such as `TASK-<slug>` with an
  optional slug, so a branch reads `feat/TASK-min-app-version-app`. When the slug is optional and
  `idPattern` matches everything after the prefix, the branch has no slug: the whole tail is the id,
  and the pull request body must name all of it (`TASK-min-app-version-app`, not `TASK-min-app`).
  `scripts/verify-ticket-branch.mjs` checks the branch under the layer's identity and that the
  pull request body names the id; a project may run it in its CI
  (`pnpm verify:ticket-branch --branch "$HEAD_REF" --body "$PR_BODY"`), a decision its layer
  records.
- **Pull request body** — names the id (`Refs #123`, or the id itself), the test plan and the
  Risk line.
- **Commit type** — always the Conventional Commit type of the ticket's commits, whatever the
  branch prefix:

| Ticket type | Commit type |
| --- | --- |
| `feature` | `feat` |
| `fix` | `fix` |
| `tech` | the one that describes the change: `refactor`, `perf`, `test`, `build`, `ci` or `docs` |
| `chore` | `chore` |

A plan that spans several areas is split by the architect into one ticket per area, linked by
their dependencies, so each ticket has one dev session, one branch and one QA session.

---

## Target version

- **Every ticket carries one**, whatever its type (`feature`, `fix`, `tech` or `chore`; a test
  or docs ticket is a `tech` one), so every ticket the flow delivers closes through a release and
  the CI/CD session knows which tickets a release ships. A dropped ticket keeps its target
  version as a record, and no release lists it (§ Dropped). The PO creates no ticket without one
  (`po-ticket` Steps 2 and 3). The architect moves none past Refinement without one
  (`refine-ticket` Steps 1 and 4): a ticket with none stops there, and under the GitHub Issues
  adapter an issue with no milestone has none. No gate reads the board, and
  `scripts/verify-ticket-branch.mjs` judges a branch and a pull request body only, so those steps
  are where the rule is checked.
- The PO sets it when it creates the ticket (`set version`); the architect confirms it during
  refinement, or proposes a correction. Only the PO runs `set version`: the first version of a
  technical ticket the architect files goes through it like a move.
- Moving a target version changes a commitment, so it goes through the PO: the architect proposes
  the move on the ticket (`comment`) and messages the PO `<id> version change`; the PO confirms
  it, sets it (`set version`) and messages the architect `<id> version set`. The board carries
  the move; the general plan names no open ticket, so it does not change.
- A release is one version: its release ticket lists every ticket whose target version is that
  version (`read version`), a dropped one aside.

---

## What a ticket carries

Written from `ticket.template.md`, in this folder; a release ticket from `release.template.md`.

- the client's requirement, verbatim;
- acceptance criteria;
- its target version, which every ticket carries;
- the link to its spec, never a copy of the spec;
- the areas and subtasks, with the files each one reserves and the tickets it depends on;
- the test plan: unit tests and the end-to-end flows by id;
- the branch and the pull request;
- the QA evidence: a link to the pull request comment that holds it;
- the risk line;
- every question and answer, as comments;
- once it is dropped, its drop record (§ Dropped), as a comment.

---

## Ready to merge

QA moves a ticket to Ready to merge only when all three hold:

1. the pull request's CI is green;
2. it has no conflict with its base branch: the default branch, or the production branch the
   layer names for a hotfix;
3. its branch contains the base branch's current tip. QA brings it current once, by merging the
   base into it (never a rebase, which could not be pushed unforced), pushes, re-runs the checks,
   and only then messages the architect `<id> ready to merge, PR #<n>`; a hotfix it leaves there
   for its release, with `<id> ready to merge, hotfix`. A pull request that was conflict-free and
   green but behind its base has turned a downstream project's default branch red.

Before it moves the ticket, QA also runs `pnpm report:doc-drift --touched-by origin/<base>` on
that current branch: a doc it lists, behind code the diff touches, sends the ticket back to
Changes requested, as `dev-ticket` Step 7 would have held it at In dev.

**Merges are serialized**, one at a time, in the architect's merge queue (`refine-ticket`
§ Merge queue), in the order the architect records on the tickets, under every merge policy. The
architect asks the owner, or merges under `low-risk`, only for the pull request at the head of
the queue, and only while all three conditions hold. After each merge, and when a pull request
behind its base reaches the head, it messages that ticket's dev session `<id> bring current`
and never brings a ticket's branch current itself: the dev session merges the base into the
branch in its own worktree, pushes it unforced and replies `<id> current <sha>`, and the
architect asks for it or merges it only once its gate passes on that head (`refine-ticket`
§ Merge queue). QA's one bring-current is the one before Ready to merge; QA is asked for no later
one.

The architect's closed ticket catalog pull request (`refine-ticket` § Record the closed tickets)
joins the same queue, under the same merge policy. It carries no ticket of its own and no QA holds
it, so the architect meets the three conditions itself, bringing it current by merging its base;
before it asks the owner for it or merges it, it checks each row it adds against its board page
(`refine-ticket` § Merge queue).

A conflict or a red check after Ready to merge sends the ticket back to Changes requested, with a
comment, since a code conflict goes back to the dev session: the dev session aborts a merge that
conflicts, pushes nothing, comments the conflict and messages the architect
`<id> changes requested`; the architect moves the ticket, takes it out of the queue and messages
the dev session `<id> changes requested`. A red check on the head it reported goes back the same
way, the architect commenting the failing check.

---

## Release stage

A project whose layer declares deploy targets ships its Done tickets, and its hotfixes, in
releases. The architect groups them (`refine-ticket` § Group a release) and the CI/CD session
deploys them (`release-ticket`). A project with no deploy target closes a ticket after Done.

- A **release ticket** has the type `release`, ships one version V, is created in Refinement,
  and lists every ticket whose target version is V, a dropped one aside.
- It enters **Ready for prod** only when every ticket it lists is Done, except a hotfix, which is
  at Ready to merge into the production branch the layer names with every § Ready to merge
  condition met against that branch's current tip; the default branch's CI is green; and the QA
  of each area the batch touches has checked it on staging or preview, with evidence on the
  release ticket. A hotfix
  gets a release of its own, and the CI/CD session merges it as that release's deploy step.
- A release ships everything merged since the last one, so before **In release** the CI/CD
  session flags every merged ticket aimed at a later version: each one sits behind a feature
  flag, or its target version moves (§ Target version).
- It enters **In release** on the owner's word, and each irreversible step needs its own word,
  recorded on the release ticket.
- It enters **Released** once every deploy target it touches passed its check in production.
- **The production branch** is the one the layer's § Branching model names: `production` by
  default, or the project's own name, such as `prod`. Every ticket skill means that branch when
  it says "the production branch".
- The default branching (a long-lived production branch), its tags-only alternative, the deploy
  target kinds, the migration rules and the hotfix live in `release-ticket`.

---

## CONTRACT

```yaml
# skill: ticket-flow — the contract; it emits nothing itself.
reads:
  - docs/process/ticket-flow.md # the project layer, written by process-intake
  - .agents/harness.config.json # delivery.mergePolicy, the merge policy (rule 4); gateBudget, the heavy gates (rule 9)
ships:
  - .claude/skills/ticket-flow/ticket.template.md
  - .claude/skills/ticket-flow/release.template.md
read_first_by: [po-ticket, refine-ticket, dev-ticket, qa-ticket, release-ticket, process-intake]
board_operations: [create, read, move, comment, link]
validated_by: verify:skills:test # scripts/verify-skills.mjs judges the structure only
done_when: the session knows its role, its adapter and the next state of its ticket
```

---

## Output

Every role, after acting on a ticket, replies with these lines, once per ticket it moved:

```text
Ticket: <id> — <from state> → <to state>
Board: <each operation run, with its command or tool call>
Message: <the one line sent, and the session it went to> | none
Pending: <the question on the ticket, or the owner's word awaited> | none
```
