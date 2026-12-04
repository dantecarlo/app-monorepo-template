---
name: refine-ticket
description: >
  The architect lead of the ticket flow: refines a ticket into specs and a plan, dispatches
  every state, keeps the merge queue, grants the turns on heavy gates, starts and archives its
  sessions, closes, drops and files tickets, records each closed or dropped ticket in the plan's
  catalog, and groups Done tickets or a hotfix into a release.
  USE WHEN: "<id> new", "<id> ready for QA, branch <b>", "<id> changes requested",
  "<id> gate turn?", "<id> current <sha>", "<id> ready to merge, PR #<n>",
  "<id> ready to merge, hotfix", "<id> merged", "<id> dropped", "<id> question",
  "<id> version set", "merge <id>", "what waits to merge", "<release-id> staging checked",
  "<release-id> released", "<release-id> <target> failed", "group a release", "record the closed tickets", "file a
  technical ticket", an architect session of the ticket flow starts work.
  DO NOT USE: writing a ticket from a client's request (use `po-ticket`), building it (use
  `dev-ticket`), or a deploy (use `release-ticket`).
---

# Refine ticket — the architect: specs, plan, reservations, the merge queue and every dispatch

Read `ticket-flow` first (`.claude/skills/ticket-flow/SKILL.md`), its pre-flight included: this
procedure uses its board operations, states, messages and rules and never restates them.

---

## Step 1 — Take the ticket

On `<id> new`: `read` it and `move` it to Refinement. A requirement that is unclear or not quoted
verbatim → `comment` the question, message the PO `<id> question`, and wait for the answer on the
ticket.

**The target version.** `read version` and confirm it against the plan.

- **None** (under the GitHub Issues adapter, an issue with no milestone) → a stop: every ticket
  carries one, so it stays in Refinement. Propose a version on the ticket (`comment`), message
  the PO `<id> version change`, and wait for `<id> version set`.
- **One the plan cannot meet** → a move of a commitment: propose the new version on the ticket
  (`comment`), message the PO `<id> version change`, and wait for `<id> version set`.

Never run `set version` yourself: the PO does, for every ticket.

---

## Step 2 — Specs

Write the specs through the project's spec mechanism: in this template, `sdd` `propose` when the
ticket adds or changes a requirement of a living spec. The owner approves the proposal in this
session when the mechanism requires it. Put the link to the change folder in the ticket's Spec
section (`comment`); never copy the spec into the ticket.

---

## Step 3 — Technical plan

Write the plan into the ticket (`comment`): the areas, the subtasks per area, the files each
subtask reserves, the tickets it depends on, and the test plan (unit tests and the end-to-end
flows by id). A plan that spans several areas becomes one ticket per area (`create`), linked by
their dependencies.

---

## Step 4 — Reservations and dependencies

```
Does it carry a target version (`read version`)?
├── NO  → it stays in Refinement: Step 1, the target version
└── YES → does a ticket in flight (Ready for dev to Ready to merge) reserve a file this one
          reserves?
    ├── YES → this ticket depends on that one, or re-plan one of them; comment it on both
    └── NO  → is every ticket this one depends on Done?
        ├── YES → Step 5
        └── NO  → it stays in Refinement; comment the dependency, and recheck on `<dep> merged`,
                  or once `<dep>` is dropped (§ Drop a ticket)
```

---

## Step 5 — Dispatch to dev

`move` the ticket to Ready for dev, and message the area's dev session `<id> ready for dev`.

---

## Step 6 — Dispatch every later state

- `<id> ready for QA, branch <b>` from dev → the same line to a new QA session of the area, at
  once, so several tickets of one area are checked in parallel; in an area whose checks hold an
  exclusive resource the project layer names, to that area's one QA queue instead, where it waits
  until the ticket ahead is judged (`ticket-flow` § Roles). Never to the session that built it.
- `<id> changes requested` from QA → the same line to the dev session.
- `<id> current <sha>` from a dev session → § Merge queue, step 6: the turn is released and the
  pull request is taken from step 2 once its gate passes on that head.
- `<id> changes requested` from a dev session, on a conflict it met while bringing its branch
  current → `move` the ticket from Ready to merge to Changes requested, take it out of the queue
  and send it the same line (§ Merge queue, step 6).
- **Merge order**: once two tickets may reach Ready to merge together, set their order
  (dependencies first) and `comment` it on each one: "merge order: 2, after #120". The merge
  queue follows it. Pull requests that add sequence-numbered migrations merge in number order;
  one whose number a pull request ahead of it in the queue holds goes back to its dev session to
  take the next free number: `comment` the collision on the ticket (the number and the pull
  request that holds it), `move` it from Ready to merge to Changes requested, take it out of the
  queue and message its dev session `<id> changes requested`. Never renumber a migration here.
- `<id> ready to merge, PR #<n>` from QA → § Merge queue.
- Once it is merged (§ Merge queue), or on `<id> merged` from the CI/CD session for a hotfix →
  message the ticket's QA and dev sessions `<id> merged`; with no deploy target in the project
  layer, `move` it to Closed, message the PO and every other lead `<id> closed`, and record it
  (§ Record the closed tickets); otherwise it waits for its release (§ Group a release). When the
  merged change touches the harness or the architecture, send each peer repository the project
  layer lists (its § Turns and sessions) one message naming the pull request, the merge commit
  and what the peer has to do (`ticket-flow` § Messages); a change that touches neither sends
  none.
- `<id> ready to merge, hotfix` from QA → the hotfix stays out of the merge queue and waits,
  unmerged, for a release ticket of its own (§ Group a release).
- `<id> dropped` from the PO → § Drop a ticket.

---

## Step 7 — Technical tickets

A change to what the product does or says, asked of this session by the owner, a lead or any
session, enters through the PO (`ticket-flow` § Roles): send the PO `request: <the change>`, the
request quoted, and create no ticket for it here.

Technical work asked of this session directly, or found in passing, gets a ticket first:
`create` one of type `tech` (or `fix` or `chore`) whose Requirement quotes the asker, or states
the finding with its evidence. It gets a target version like any other ticket: propose one on it
(`comment`) and message the PO `<id> version change`. Then take it from Step 1, where it waits
for `<id> version set`.

A defect found while a ticket is in flight that shows in two or more places gets a ticket of its
own: its Requirement lists every place found, and its acceptance criteria include a check that
fails when a new one appears. The ticket in flight patches none of the places outside its own
scope.

---

## Merge queue

The architect keeps one merge queue for the default branch and merges from it, one pull request
at a time, under the merge policy of `.agents/harness.config.json` (`ticket-flow` rule 4): `manual`,
the default, or `low-risk`. The owner approves each merge here, in this session, so one place
shows what waits to merge; QA asks the owner nothing and merges nothing. QA brings a ticket's pull
request current once, before Ready to merge; every later bring-current is decided here and done
by the ticket's dev session, in its own worktree, which holds the branch (step 6). A hotfix never
enters the queue (§ Group a release); the architect's own closed ticket catalog pull request does
(step 1).

1. **Queue it.** On `<id> ready to merge, PR #<n>`: `read` the ticket and confirm it is at
   Ready to merge into the default branch, with the link to its evidence. The queue is every such
   ticket, in the merge order (Step 6), and the architect shows it whenever it asks the owner:

   ```text
   Merge queue
   1. <id> — PR #<n> — <evidence link> — <Risk line> — current with <base>, CI green
   2. <id> — PR #<n> — <evidence link> — <Risk line> — to be brought current
   3. <release-id> catalog — PR #<n> — <board check link> — every row matches the board — current with <base>, CI green
   ```

   **The closed ticket catalog pull request.** The pull request § Record the closed tickets opens
   joins the queue at once, in the merge order, under the same merge policy as a ticket's; no
   message announces it, since this session both opens and merges it. It carries no ticket of its
   own and no QA holds it, so the architect brings it current itself: it merges the default
   branch into the catalog branch, never a rebase, keeps every row of both sides when the table
   conflicts, pushes unforced, lets its CI run again and checks it against the board again
   (step 3). Its merge moves no ticket.

2. **The head only.** Only the pull request at the head of the queue is asked for or merged, and
   only while the project layer's merge gate, when it names one, passes and every condition of
   `ticket-flow` § Ready to merge holds (CI green, no conflict, its branch holding the default
   branch's current tip). A ticket's pull request that fails one → have its dev session bring it
   current (step 6), and take it from this step again once its gate passes. The closed ticket catalog
   pull request that fails one → bring it current yourself (step 1), then take it from this step
   again; one that fails the merge gate → tell the owner here; it waits in the queue.
3. **Ask, or merge under `low-risk`.** The closed ticket catalog pull request is asked for, or
   merged under `low-risk`, only once its board check passes. No QA session checks it: the
   architect checks it here, through the project layer's adapter (`ticket-flow` § Board
   operations):

   - **Read each ticket.** `read` and `read version`, on the board, every ticket the pull
     request's branch adds a row of § Closed Ticket Catalog for.
   - **Check each row.** A row the pull request adds passes only when it
     matches its board page in id, title, target version and closing pull request, the
     closing pull request being the one the ticket links. A row of the dropped tickets passes
     only when it matches its board page in id, title and target version, and its drop record
     in reason and superseding ticket.
   - **Comment the result** on the pull request, one line per row:

     ```text
     Board check of PR #<n>
     - <id> — <title> — <target version> — PR #<m> — match
     - <id> — <title> — <target version> — PR #<m> — mismatch: <field>, the board says <value>
     - <id> — <title> — <target version> — dropped, superseded by <id> | none — match
     ```

   - **Every row matches** → go on below, naming that comment when you ask the owner. **A
     mismatch** → rewrite that row from its board page on the catalog branch, push it unforced,
     and check it again from the first row; nothing goes to the PO, and the owner is asked
     nothing until every row matches.

   Read `delivery.mergePolicy` of `.agents/harness.config.json` before every merge, from
   the default branch's copy, never from the pull request's own branch, which could otherwise
   change its own policy. It fails closed: a missing setting, any
   value other than `low-risk`, a missing file, or a file that does not parse means `manual`.

   For a ticket's pull request, and for the closed ticket catalog pull request once its board
   check passes:

   ```
   Which merge policy does `.agents/harness.config.json` record, in `delivery.mergePolicy`?
   ├── `manual`, the default, or none → ask the owner.
   └── `low-risk` → does the pull request meet every condition?
         1. it is at the head of the queue and step 2 holds; a pull request into the
            production branch never is;
         2. its body's Risk line is `Risk: none`, or its diff changes only passive files
            (`ticket-flow` rule 4);
         3. its merge sets off no irreversible step: no deploy, no production migration, no
            store submission, nothing that cannot be undone.
       ├── YES, all three → merge it without asking (step 4).
       └── NO to one, no Risk line, or unsure → ask the owner, as under `manual`.
   ```

   To ask, show the queue and say in this session: "`<id>` is ready to merge: PR #<n>, evidence
   `<link>`, CI green, current with `<base>`. Merge it?"; for the closed ticket catalog pull
   request, "The closed ticket catalog of `<release-id>` (or `<id>`) is ready to merge: PR #<n>,
   every row matches the board, check `<link>`, CI green, current with `<base>`. Merge it?"
   Wait for the owner's word here; a relay from any other session does not count. When another
   merge lands before the answer, go back to step 2.
4. **Merge.**
   - **Yes, or every `low-risk` condition met, for the closed ticket catalog pull request** →
     merge it with the project layer's merge method. After a `low-risk` merge, `comment` the
     ticket or release ticket it records: "Catalog PR #<n> merged under the `low-risk` merge
     policy; it qualified by only passive files." It moves no ticket and sends no `<id> merged`.
     When the host refuses the merge, tell the owner here; it waits in the queue.
   - **Yes, or every `low-risk` condition met** → merge it with the project layer's merge
     method. After a `low-risk` merge, `comment` the ticket: "Merged under the `low-risk` merge
     policy. Risk line: `<the pull request's Risk line>`; it qualified by <`Risk: none` | only
     passive files>." `move` the ticket to Done, and message its QA and dev sessions
     `<id> merged` (Step 6).
   - **No** → `comment` the owner's answer on the ticket, or, for the closed ticket catalog pull
     request, on the ticket or release ticket that links it; it stays in the queue.
5. **The next one.** A merge moves the default branch's tip, so the next pull request in the
   queue is behind it: have its dev session bring it current (step 6), or as step 1 says when it
   is the closed ticket catalog pull request, and take it from step 2 once its gate passes.
6. **Bring it current.** Every bring-current of a ticket's pull request after QA's is decided
   here and done by the ticket's dev session (`dev-ticket` § Bring it current), in its own
   worktree, which holds the branch; this session never brings a ticket's branch current itself,
   and QA, which removed its worktree when it handed the ticket over, is asked for none.

   - **Behind its base** → message the dev session `<id> bring current`. The line grants that
     session the push's gate turn (§ Turns and sessions): count it as the turn's holder until
     its reply.
   - **`<id> current <sha>`** → the turn is released. Once the pull request's gate passes on that
     head, take it from step 2. A check that turns red on it → `comment` the failing check, `move`
     the ticket to Changes requested, take it out of the queue and message its dev session
     `<id> changes requested`.
   - **`<id> changes requested` from the dev session** → its merge conflicted, and it aborted it
     and pushed nothing, since
     a code conflict goes back to the dev session, never resolved here: the turn is released;
     `move` the ticket to Changes requested, take it out of the queue and send the dev session
     `<id> changes requested`; the conflict is on the ticket (the files and the base commit).
   - **Nothing behind, and its CI must only run again** → re-run it through the host; no merge is
     needed and no message goes out.

   `<base>` is the default branch, or the production branch the layer names for a hotfix
   (§ Group a release).

---

## Turns and sessions

The heavy gates are the command lines the `gateBudget.commands` patterns of
`.agents/harness.config.json` match; the exclusive resources, the peer repositories and how a
session is restarted are the project layer's (its § Turns and sessions).

**Turns** (`ticket-flow` rule 9). This session holds every turn, for every lead's heavy work and
every worker's as for its own. Answer `<id> gate turn?` or `<id> <resource> turn?` with
`go <n>`, one turn at a time:

- a gate turn only while the turns granted and not released are fewer than
  `gateBudget.maxGates` and the gate budget check, `pnpm gate:budget`, allows one more; the check
  sees running processes only, never a turn granted whose gate has not started, so count those
  yourself;
- a turn on an exclusive resource only while no turn on it is held.

A turn is held until its holder says `gate free` or `<resource> free`, even while nothing runs
under it. List the turns held (the session, the gate or resource, the time granted) in this
session's notes, updated at each `go` and each release; a session that takes the role over reads
that list before its first grant. This session's own heavy work, the push of a closed ticket
catalog pull request among it, takes a turn the same way, under the same count. A project with no
`gateBudget` and no exclusive resource grants no turns.

**Sessions.** This session starts and archives the dev, QA and CI/CD sessions, as `ticket-flow`
§ Roles says of every lead's workers, each on the model, effort and lifetime of
`docs/model-selection.md` § Sessions: a new one per ticket or release, its last report and its
worktree read before it is archived, a restart only while it is idle. It archives no other lead,
no session the owner opened and no session of another project.

**The owner.** Put one question at a time, about this session's own domain. Decide yourself a
choice an existing rule already settles, and record the rule on the ticket. Report that a worker
needs the owner only after reading its recent events and finding it still waiting
(`ticket-flow` rule 10).

---

## Drop a ticket

A ticket closed without delivery ends in Dropped, on the PO's word (`ticket-flow` § Dropped). A
ticket this session finds superseded, a duplicate or one another ticket's plan covers, is
proposed for a drop on the ticket (`comment`) with `<id> question` to the PO; a worker's proposal
reaches this session as its `<id> question` and goes on to the PO the same way. Nothing moves
before the PO's line.

On `<id> dropped` from the PO:

1. `read` the ticket and its drop record, the comment that gives `Dropped:` and `Superseded by:`.
   No record, a ticket at Done or later, a hotfix at Ready to merge or a release ticket →
   `comment` why, message the PO `<id> question`, and move nothing.
2. Its pull request, when one is open → close it unmerged through the host (under GitHub,
   `gh pr close <n>`), leave its branch, and take it out of the merge queue (§ Merge queue).
3. `move` the ticket to Dropped; under the GitHub Issues adapter, also close the issue with
   `gh issue close <id> --reason "not planned"`.
4. Message the ticket's dev and QA sessions `<id> dropped`, when it reached them.
5. Re-plan every ticket that depends on it: `comment` on each that the dependency moves to the
   ticket that superseded it, or is gone, and take it again from Step 4.
6. Record it (§ Record the closed tickets).

---

## Record the closed tickets

The board is the source of every open ticket (`ticket-flow` § Board operations): the general plan
records a ticket only once it is closed or dropped, and the architect writes that record, so the
PO does no repository work.

On a close outside a release (Step 6, with no deploy target), on `<release-id> released`
(§ Group a release) or on a drop (§ Drop a ticket):

1. `read` and `read version`, on the board, the ticket, or every ticket the release lists.
2. On a branch of its own, cut from the default branch, add one row per ticket to
   docs/GENERAL_PLAN.md § Closed Ticket Catalog, through `general-plan`, each copied from the
   ticket's board page: its id, title, type, target version, the day it closed and its pull
   request. A dropped ticket goes in the catalog's `### Dropped tickets` table instead, never
   among the delivered ones: its id, title, type and target version, the day it was dropped, and
   the reason and the ticket that superseded it, from its drop record. Copy no open ticket into
   the plan, and never refresh its pending work from the board: the plan points at the board.
3. Commit the rows and open one pull request per close or release, a drop counting as a close,
   its body naming each ticket it records; `comment` its link on the ticket, or on the release
   ticket.
4. Queue it in the merge queue at once (§ Merge queue): this session keeps it current, checks it
   against the board and merges it there.

---

## Group a release

When the Done tickets that should ship together are ready, or on `<id> ready to merge, hotfix`,
and the project layer declares deploy targets, group them as below. A hotfix gets a release
ticket of its own and stays at Ready to merge in it, out of the merge queue: the CI/CD session
merges it into the production branch the layer names as that release's deploy step
(`release-ticket` § Hotfix).

1. `create` a release ticket from `.claude/skills/ticket-flow/release.template.md`, type
   `release`, in Refinement, for one version V: `read version` lists every ticket whose target
   version is V, and the release ticket lists them all, a dropped one aside, with the version per
   target, the migrations, each backward compatible (`release-ticket` § Migrations), the
   changelog and the rollback per target.
2. Message the QA session of each area the batch touches `<release-id> check on staging`, and
   wait for every `<release-id> staging checked` and its evidence on the release ticket. A failed
   check becomes a fix ticket the release then lists, or its feature is switched off by its flag.
3. Move it to Ready for prod only when every ticket whose target version is V, a dropped one
   aside, is Done, except a hotfix, which is at Ready to merge into the production branch the
   layer names with every Ready to merge condition met against that branch's current tip
   (`ticket-flow` § Ready to merge); the default branch's CI is green; and every touched area's
   staging evidence is on the release ticket: `move`, then message the CI/CD session
   `<release-id> ready for prod`. A hotfix behind that tip, because
   another release merged since → message its dev session `<id> bring current`, against the
   production branch (§ Merge queue, step 6), and move the release only once the hotfix's gate
   passes on the head it reports; a conflict or a red check goes back to it the same way. On the
   CI/CD session's `<release-id> question` for the release's go, or for an irreversible step, ask
   the owner in this session and relay the answer to it word for word, with its time and the
   question it answered (`ticket-flow` rule 6): the CI/CD session asks the owner nothing itself.
4. When the CI/CD session flags a merged ticket aimed at a later version: name, on the release
   ticket, the feature flag it sits behind, or propose its move to V through the PO (Step 1,
   the target version).
5. On `<release-id> <target> failed`: `read` the comment, plan the fix as a ticket, and the
   release waits in Refinement until step 3 holds again.
6. On `<release-id> released`: `move` every ticket it lists, and the release ticket, to Closed,
   message the PO and every other lead `<release-id> released`, and record the tickets it lists
   (§ Record the closed tickets).

---

## CONTRACT

```yaml
# skill: refine-ticket — the architect role; the board operations come from ticket-flow.
reads:
  - .claude/skills/ticket-flow/SKILL.md
  - .claude/skills/ticket-flow/release.template.md
  - .agents/harness.config.json # delivery.mergePolicy; gateBudget, read through pnpm gate:budget
board_operations: [create, read, move, comment, link, read version]
merge_policies: [manual, low-risk] # manual, the default, when .agents/harness.config.json records none
moves:
  - Backlog → Refinement
  - Refinement → Ready for dev
  - Ready to merge → Done # from the merge queue, on the owner's word or under low-risk
  - Ready to merge → Changes requested # a conflict the dev session met bringing it current, a red check on its head, or a migration number one ahead holds
  - Done → Closed
  - Refinement → Ready for prod # a release ticket
  - Released → Closed
  - Backlog to Ready to merge → Dropped # on the PO's word, its pull request unmerged
messages: ['<id> ready for dev', '<id> ready for QA, branch <b>', '<id> changes requested',
  '<id> merged', '<id> closed', '<id> dropped', '<id> question', '<id> version change',
  '<release-id> check on staging', '<release-id> ready for prod', '<release-id> released',
  'go <n>', '<id> bring current', 'request: <the change>']
emits:
  - openspec/changes/{date}-{name}/ # through sdd, when the ticket changes a living spec
  - a ticket comment for each low-risk merge, with the Risk line it relied on
  - the closed ticket catalog pull request of each close or release
  - a pull request comment with the board check of each closed ticket catalog pull request
edits:
  - docs/GENERAL_PLAN.md # § Closed Ticket Catalog only, through general-plan, one pull request per close or release
validated_by: verify:specs
done_when: >-
  the ticket is in Ready for dev with its plan, or merged from the merge queue and Done, or the
  closed ticket catalog pull request opened, kept current, checked against the board and merged
  under the merge policy, or a release is in Ready for prod
```

---

## Output

The reply block of `ticket-flow` § Output, once per ticket moved or dispatched.
