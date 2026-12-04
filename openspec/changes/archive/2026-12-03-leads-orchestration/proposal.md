# Proposal: three lead sessions, and the orchestration rules a project can replicate

> **Status:** archived — 2026-12-04

## Why

The template's ticket flow has one orchestrator, the architect, and says nothing about the machine
its sessions share. No rule stops several sessions from starting heavy gates at once; every area
has exactly one QA session (`.claude/skills/ticket-flow/SKILL.md:194`); the PO is a session
started when a ticket needs one (`docs/model-selection.md:44`); and any session may ask the owner
(`.claude/skills/ticket-flow/SKILL.md:176`). Certifipago measured what that costs and wrote its
architect's orchestration down as rules in #1020 (merge 429b94daf): on 2026-11-20 four validation
runs and two installs at once left 0.4 GB free of 47.1 GB and gates failed on timeouts that were
not bugs, and on 2026-12-03 a session waited about 17 hours on a permission prompt on its own
screen. This change ports those rules, adapted to the template, and extends them with the owner's
three-leads model: the PO and Marketing orchestrate their own work, like the architect.

The owner's words, verbatim:

- 2026-11-13 (translated from Spanish), in Certifipago, the origin of every harness port: "When
  something is done to the harness or the architecture of the project, tell the template so it
  does it too once the work is finished."
- 2026-12-03 17:21 (translated from Spanish), in Certifipago, the request behind #1020: "All this
  that is happening, can you leave it as rules so that it can be replicated?"
- 2026-12-03 (translated from Spanish), on adopting Certifipago's orchestration in the template:
  "Only one change would be needed: PO and Marketing are sessions like the Arquitecto, so they are
  also their own orchestrators, although the PO sends things to the Arquitecto; we need to see
  what the best way would be"
- 2026-12-03 (translated from Spanish), on the three-leads model below: "Yes, I approve it"
- 2026-12-03 (translated from Spanish), approving this proposal, relayed by the coordinating
  session word for word with the question it answered, "Do you approve the three-leads proposal,
  with Q1 = the dev session, Q2 = yes and Q3 = yes?": "yes, I approve it"

"The Arquitecto" is the name of Certifipago's architect session. The five points of the port were
put to the owner with a fit analysis; "only one change" approves points 1 and 5 as proposed, since
neither drew an objection, and points 2, 3 and 4 were decided as written here.

### The owner's decisions

1. **Gate budget.** A `gateBudget` section in `.agents/harness.config.json`, declared in
   `.agents/contracts/harness-config.schema.json`, both write-guarded. The template's default: one
   heavy gate at once, 4 GB free to start one, no hook run (the template has no pre-push hook). A
   new script, scripts/gate-budget.mjs, reads it and counts the heavy gates of the whole machine
   (a validation run, an install, a push; a push claims the validation it spawns; it errs toward
   over-counting) and the free memory, through the process listing of
   `scripts/agent-harness/reaper/platform.mjs:133`. It validates the values itself, since the
   schema gate checks no minimum. Certifipago keeps its budget in a markdown block of its layer: a
   parity-ledger row records the difference.
2. **`<id> current <sha>` is kept.** The architect decides when a branch must be brought current;
   the ticket's worker session does the merge and reports `<id> current <sha>`. The architect no
   longer brings a ticket's branch current itself (TICKET-33 today,
   `.claude/skills/refine-ticket/SKILL.md:220`), and `scripts/verify-skills.mjs:289`, which
   refuses `<id> bring current`, changes with it.
3. **A colliding migration number** goes back to the ticket's worker session as
   `<id> changes requested`; the architect never renumbers it itself.
4. **Owner contact, in full.** A session a lead started never asks the owner on its own screen,
   permission prompts included; every question goes to its lead. The routing of `<id> question`
   (`.claude/skills/ticket-flow/SKILL.md:176`) and TICKET-36 change with it, so no contradiction
   is left.
5. **Pattern findings.** A finding in two or more places makes a ticket of its own, with a census
   and a gate, never a local patch: ported as Certifipago worded it, and flagged here (Q2).

### The three-leads model, approved

- PO, Architect and Marketing are long-lived lead sessions. Each talks to the owner directly,
  about its own domain only, one question at a time.
- Each lead starts and archives only its own workers: the PO an optional worker per research or
  client request; the Architect dev, QA and CI/CD; Marketing one worker per piece.
- Workers never contact the owner.
- Every change to the product enters through the PO as a ticket, Marketing's requests included:
  Marketing → PO → Architect, never Marketing → Architect.
- The Architect tells the PO and Marketing when something reaches production.
- The Architect holds the machine turns (the gate budget and any exclusive resource, such as a
  shared development database) for every lead's heavy work.
- No lead archives another lead.
- Each lead keeps its memory in files and on the board.
- QA runs in parallel, except an area whose checks hold an exclusive resource.
- The Marketing lead is a role `process-intake` offers, not one every project has.

## What changes

- **Leads and workers** (TICKET-40, TICKET-37). `ticket-flow` § Roles names the three leads, what
  each starts and archives, and that no lead archives another; the Independent area row becomes
  a Marketing row, optional. Rule 8 says once per state change or turn, and that a worker is
  archived by the lead that started it, never deleted. `scripts/verify-skills.mjs` holds the
  leads and the Marketing row (its `ROLES` list swaps Independent area for Marketing).
  `docs/model-selection.md` § Sessions makes the PO a long-lived lead and adds the Marketing lead
  and each lead's workers.
- **Product changes through the PO** (TICKET-41). The Marketing lead sends the PO
  `request: <the change>`; the PO writes the ticket and tells the architect and the Marketing lead
  `<id> new`; the architect tells the PO and the Marketing lead `<release-id> released`, or
  `<id> closed` with no deploy target.
- **Owner contact** (TICKET-42, TICKET-36, TICKET-32, TICKET-16). Rule 10: a worker never asks the
  owner on its own screen, a permission prompt included; its `<id> question` goes to its lead.
  Rule 6: an approval counts in the lead that asked the owner, and reaches a worker only as that
  lead's relay, word for word. `dev-ticket` sends its questions to the architect, a worker that
  finds a ticket superseded asks its lead, and the CI/CD session no longer asks the owner for a
  release or an irreversible step: it asks the architect with `<release-id> question` and waits
  for the relay (`.claude/skills/release-ticket/SKILL.md:54`, `:71` today).
- **Turns** (TICKET-43). Rule 9 and five lines of § Messages: `<id> gate turn?`,
  `<id> <resource> turn?`, `go <n>`, `gate free`, `<resource> free`. `refine-ticket` gains
  § Turns and sessions, which grants one turn at a time after `pnpm gate:budget`, counting the
  turns granted and not started itself.
- **The gate budget check** (TICKET-44, TICKET-45). scripts/gate-budget.mjs and its tests,
  `gate:budget` and `gate:budget:test` in `package.json`, the test a preflight step of
  `.agents/contracts/gates.json` and blinded there; `scripts/agent-harness/reaper/plan.mjs`
  exports `holds` (`:173`) so the check reuses the reaper's parent test. `gateBudget` joins the
  schema as an optional block, and the template's config records 1 gate, 4 GB and the patterns
  of a push, a validation run and an install. `scripts/verify-harness-config.mjs` learns the
  `integer` and `number` types (`:115` reads `array`, `object` and `string` only), which a number
  in the schema needs (Q3). TICKET-34 is unchanged: it states the blocks of the project's facts,
  and `gateBudget` is a setting beside `delivery`.
- **Bringing a branch current** (TICKET-33, TICKET-11, TICKET-23, TICKET-25). After QA's one
  bring-current, the architect sends the ticket's dev session `<id> bring current`, which grants
  the push's gate turn with it; the dev session merges the base in its own worktree, which holds
  the branch, pushes unforced and replies `<id> current <sha>`, which releases the turn. A
  conflict: the dev session aborts, comments it and replies `<id> changes requested`; the
  architect moves the ticket to Changes requested and sends the line back. The architect's spare
  worktree and background push go. `scripts/verify-skills.mjs` holds the two lines in
  `ticket-flow` § Messages, `<id> bring current` in `refine-ticket` § Merge queue, a new
  `dev-ticket` § Bring it current, and still refuses `<id> bring current` in `qa-ticket`. Five
  tests of the old rule are removed and one is inverted (`tasks.md` T8 names them).
- **QA in parallel** (TICKET-46). Several QA sessions per area, one per ticket, except an area
  whose checks hold an exclusive resource, whose QA is one queue. `qa-ticket`'s description
  (`.claude/skills/qa-ticket/SKILL.md:4`), `process-intake` (`.claude/skills/process-intake/SKILL.md:65`)
  and its template (`.claude/skills/process-intake/ticket-flow.template.md:52`) drop "one per
  area".
- **Merge order of migrations and the peer note** (TICKET-47, TICKET-48). Numbered migrations merge
  in number order, a colliding number back to the dev session; a merged harness or architecture
  change is announced to each peer repository the layer lists.
- **Pattern findings** (TICKET-49). `refine-ticket` Step 7, as Certifipago worded it (Q2).
- **The intake** (TICKET-50). `process-intake` asks for the leads, the workers, the gate budget
  (written to `gateBudget`, proved with `pnpm gate:budget`), the exclusive resources, the QA
  lanes, the peer repositories and the restart; its layer template gains § Turns and sessions
  between § Deploy targets and § Branching model, and a Marketing lead row in place of
  Independent area (`.claude/skills/process-intake/ticket-flow.template.md:54`).
- **Records.** An ADR, docs/decisions/0005-three-lead-sessions.md, since the leads model outlives
  this change, so no design.md; 0005 is the next free number on `main` today, and another change
  also writes one, so the ADR takes the next free number when this change merges; a
  `docs/code-standards.md` § 21 row for the budget; the gate rows of `docs/harness.md` (§ 3a, 3c,
  3d and 3h, whose type list at `docs/harness.md:908` changes); rows of `docs/maps/global-map.md`; the claims of `template.manifest.json`; the
  descriptions of `.claude/skill-registry.md`; and two rows of the parity ledger
  (`docs/INIT_AND_HARNESS_PLAN.md:386`), one each way.
- **At archive.** The spec's `Governs` line gains scripts/gate-budget.mjs and its Purpose names
  the leads and their workers; TICKET-09's evidence is re-mapped, since its lines drifted
  (`package.json:59` is `updaters:run:test`; the claim sits at `package.json:60`,
  `package.json:93`, `.agents/contracts/gates.json:507` and `.agents/contracts/gates.json:554`
  today, and moves again with this change); harness/process-reaper is re-verified, since
  `scripts/agent-harness/reaper/plan.mjs` gains an export.

## Out of scope

- **Certifipago's `hookRun`** pairing, which claims a validation its pre-push hook starts with no
  parent link: the template has no pre-push hook, and a pair whose link is lost is counted as
  two, the safe error. The check holds no `hookRun` field.
- **Certifipago's project values**: its development database, its one App QA emulator,
  `gh pr merge --merge`, three gates, its Marketing session names and its archive-then-unarchive
  restart. The template has no project layer; `process-intake` asks for each.
- **Certifipago's ticket-skill evals, its .codex-review adjudication and its .agents/skills/
  mirror**: the template has none of the three.
- **A Marketing skill and its router row.** The Marketing lead's procedure is the project's; the
  template ships its role row and the rules every lead follows, so `AGENTS.md`'s router gains no
  row.
- **The closed ticket catalog pull request** stays the architect's to bring current (TICKET-31):
  no worker holds it. Its push takes a gate turn like any heavy work.
- **A hook that refuses a heavy gate started without a turn**, and a gate on duplicate migration
  numbers: nobody asked for either; the turn is a procedure the check informs.
- **`openspec/README.md`** gains nothing: its § 2.1 table names each spec and its prefix only
  (`openspec/README.md:66`), and the governed path goes in the spec's header.
- **Certifipago's side**: the three-leads model, the dev session's bring-current and the
  harness-config placement are recorded as parity-ledger rows for its Arquitecto, not built here.

## Open questions

Each was answered by the owner's approval of 2026-12-03 quoted under § Why, and is closed:

- **Q1 answered:** the ticket's dev session brings the branch current.
- **Q2 answered:** yes; TICKET-49 is built as worded.
- **Q3 answered:** yes; the schema gate learns the `integer` and `number` types, and the test
  plants `boolean`.

The questions as they were asked:

- **Q1** — "The ticket's worker session" (decision 2) is read as the ticket's **dev session**: its
  worktree holds the branch, so no detached worktree is needed, and a code conflict is already the
  dev's (TICKET-33). The alternative is the QA session, which brings the branch current once
  today but removes its worktree when it hands the ticket over, and which `qa-ticket` forbids to
  move a ticket back from Ready to merge (TICKET-11).
- **Q2** — TICKET-49, the pattern-finding rule, is a new rule of the owner's to state: ported as
  Certifipago worded it, for the owner's yes.
- **Q3** — Declaring `gateBudget` in the schema (decision 1) needs the schema gate to read the
  `integer` and `number` types, which it refuses today (`scripts/verify-harness-config.mjs:115`).
  That is a gate change, so it is named here for the owner's yes: the gate learns those two types
  and still reads no `minimum`; the test "a schema type the gate does not read is refused" plants
  `boolean` instead of `integer` (`scripts/verify-harness-config.test.mjs:324`), since `integer`
  becomes a type the gate reads, and keeps what it asserts.

## Affected specs

- `openspec/specs/harness/ticket-flow/spec.md`: adds TICKET-40 to TICKET-50; modifies TICKET-11,
  TICKET-16, TICKET-23, TICKET-25, TICKET-32, TICKET-33, TICKET-36 and TICKET-37; at archive, its
  `Governs` line gains scripts/gate-budget.mjs, its Purpose names the leads, and TICKET-09's
  evidence is re-mapped without changing what it states. Another change, doc-drift, not yet on
  `main`, adds TICKET-39 and modifies TICKET-11, so this change's added IDs start at TICKET-40,
  and its TICKET-11 is merged only once rewritten on doc-drift's version of it, after that change
  is on `main`: the archive merges every other delta and leaves that task open.
- `openspec/specs/harness/process-reaper/spec.md`: no requirement changes; re-verified at archive,
  since `scripts/agent-harness/reaper/plan.mjs` exports `holds`.

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
A quote is in English. A request written in another language is translated faithfully and
completely, and the date is marked with the language it came from:
- 2026-01-01 (translated from Spanish): "<the whole request, in English>"
-->
