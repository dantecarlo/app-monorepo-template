# ADR 0005 — Three lead sessions, each orchestrating its own workers

- Status: Accepted
- Date: 2026-12-03
- Deciders: The owner (change `2026-12-03-leads-orchestration`), template maintainers
- Number: 0005 is the next free number on `main` on 2026-12-03; another change also writes an ADR
  0005, so this record takes the next free number when its change merges.

## Context

The ticket flow had one orchestrator, the architect. It said nothing about the machine its
sessions share, it gave every area exactly one QA session, it started the PO only when a ticket
needed one, and it let any session ask the owner. Certifipago, a project derived from this
template, measured what that costs and wrote its architect's orchestration down as rules (its
pull request 1020): on 2026-11-20 four validation runs and two installs at once left 0.4 GB free
of 47.1 GB and gates failed on timeouts that were not bugs, and on 2026-12-03 a session waited
about 17 hours on a permission prompt on its own screen.

The owner, 2026-12-03 (translated from Spanish), on adopting that orchestration here: "Only one
change would be needed: PO and Marketing are sessions like the Arquitecto, so they are also their
own orchestrators, although the PO sends things to the Arquitecto; we need to see what the best
way would be". On the model below (translated from Spanish): "Yes, I approve it". And approving
the change that builds it, relayed word for word with the question it answered, "Do you approve
the three-leads proposal, with Q1 = the dev session, Q2 = yes and Q3 = yes?" (translated from
Spanish): "yes, I approve it". "The Arquitecto" is the name of Certifipago's architect session.

## Decision

1. **Three leads.** The PO, the architect and, in a project whose layer names one, the Marketing
   lead are long-lived lead sessions. Each talks to the owner directly, about its own domain only,
   one question at a time, and keeps its memory in files and on the board. The Marketing lead is
   a role `process-intake` offers, not one every project has.
2. **Each lead orchestrates only its own workers.** The PO starts an optional worker per research
   or client request; the architect the dev, QA and CI/CD sessions; the Marketing lead one worker
   per piece. A lead reads a worker's last report and its worktree before archiving it, restarts
   one only while it is idle, and never archives another lead, a session the owner opened or a
   session of another project.
3. **A worker asks its lead, never the owner**, a tool's permission prompt included; an approval
   reaches a worker only as its lead's relay, word for word, with its time and the question it
   answered.
4. **Every product change enters through the PO**, the Marketing lead's included, as
   `request: <the change>`, which the architect also sends for one asked of it; the architect
   tells the PO and every other lead what reached production.
5. **The architect holds the machine's turns.** A heavy gate (the command lines `gateBudget` in
   `.agents/harness.config.json` lists, checked by `pnpm gate:budget`) or an exclusive resource
   the layer names runs only on a turn the architect grants, for every lead's work, its own
   included.
6. **The dev session brings its branch current after QA's one bring-current**, on the architect's
   `<id> bring current`, in its own worktree, and replies `<id> current <sha>`; a conflict goes
   back to it through Changes requested.
7. **QA runs in parallel**, a session per ticket, except in an area whose checks hold an exclusive
   resource, whose QA is one queue. Merges stay serialized in the architect's merge queue.

The rules live in `.claude/skills/ticket-flow/SKILL.md` § Roles and rules 6, 8, 9 and 10, the
role skills and `process-intake`; their requirements are TICKET-40 to TICKET-50 of the living
spec harness/ticket-flow.

## Rejected

- **One orchestrator for every session**, as Certifipago runs it: the owner's "PO and Marketing
  are sessions like the Arquitecto" makes each a lead of its own work.
- **The Marketing lead asking the architect directly**: scope is the PO's, so a request the
  architect received from Marketing would bypass the one session that owns it.
- **The architect bringing a queued branch current from a spare worktree of its own**, the rule
  before this change: the dev session's worktree already holds the branch, a conflict is already
  the dev's to resolve, and the architect's session stays free to dispatch.
- **The QA session bringing it current every time** (the alternative to the owner's Q1): QA
  removes its worktree when it hands a ticket over, and moves no ticket back from Ready to merge.
- **The budget in a markdown block of the project layer**, as Certifipago keeps it: the harness
  config is the one machine-read file of a project's settings, declared by a schema the gate
  reads.
- **A hook that refuses a heavy gate started without a turn**: nobody asked for one, and the turn
  is a procedure the check informs.

## Consequences

- Several sessions share one machine without starving it: one heavy gate at a time by default,
  and only while 4 GB are free, a budget each project sets in its own config.
- No worker blocks on a prompt only the owner can answer; its question waits on the ticket, and
  its lead asks the owner once.
- The PO and the Marketing lead live as long as the architect, which costs their context; their
  workers live one ticket, request or piece, which keeps the long-lived context small.
- The dev session lives until its ticket is Done, since every later bring-current is its.
- Not covered: whether a session follows these rules. They are procedures a session reads;
  `scripts/verify-skills.mjs` holds the skills to name them, and `pnpm gate:budget` informs a
  turn, but nothing refuses a gate started without one.
