# Proposal: every skill complete, held by `verify:skill-completeness`

> **Status:** open

## Why

Decision 29 of `docs/INIT_AND_HARNESS_PLAN.md`, the owner's, sets the bar every shipped skill
meets: a `SKILL.md`; a description of at most 500 characters that leads with the user's words
and names a DO NOT USE sibling; an `evals/evals.json` with at least three cases, each with a
prompt, an expected output and assertions; and a template, a `templates/` file or an Output
section, that its evals assert. A skill missing a part is completed, never removed, and
`verify:skill-completeness` holds the bar in `pnpm validate`.

No skill but one meets it today. Of the 35 skills under `.claude/skills/`, measured on
2026-12-05 at `8a40a88b`:

- only `sdd` has `evals/`; the other 34 have none;
- 34 descriptions are past 500 characters (from 510 for `product-analytics` to 986 for
  `refine-ticket`), and only `sdd` opens with the user's words;
- 22 have neither an Output section nor a `templates/` file;
- 4 name no installed skill after DO NOT USE (`archify`, `general-plan`, `product-discovery`,
  `propagate-from-template`), and 2 core skills name one a prune removes: `arch` names `archify`
  (the `diagrams` capability) and `ticket-flow` names `sdd` (the `sdd` capability), so a
  project that prunes either is left pointing at a skill it does not have.

The only check is `verify:skill-frontmatter`, which holds a description to 1,024 characters and
to the words `USE WHEN:` and `DO NOT USE:`, and exempts a vendored skill from the second. No
check reads evals or a template.

The owner's words, verbatim:

- 2026-12-05 (translated from Spanish): "Q3 approved". Q3 of the change
  `2026-12-05-src-structure-and-layer-contract` (#108) asked whether the rest of stage 4.2, skill
  completeness among it, runs as its own change after that one; the main session relayed the
  approval and started this change the same day, with decision 29's 500-character limit as the
  request.
- 2026-12-05 (translated from Spanish): "I approve it", answering "Do you approve #111 with both
  recommendations (Q1 and Q2)?", relayed by the main session. That approves this proposal and
  decides Q1 and Q2 as recommended (§ Open questions).

## What changes

1. **`pnpm verify:skill-completeness`**, a new gate (`scripts/verify-skill-completeness.mjs`),
   holds every folder under `.claude/skills/` to decision 29, read as rules a script can decide:
   - the folder holds a `SKILL.md` (SKILL-01);
   - the description, parsed by the frontmatter reader `verify-skill-frontmatter.mjs` already
     exports, is a text of at most 500 characters (SKILL-03);
   - it **leads with the user's words**: it opens with `USE WHEN:` followed by a double-quoted
     phrase, and after that clause says what the skill does in a sentence, the one the docs
     generator's `summaryOf` reads for the skill lists (SKILL-04);
   - it **names a DO NOT USE sibling**: after `DO NOT USE:` at least one backticked skill name,
     and every backticked word of skill-name shape there is a skill under `.claude/skills/` other
     than this one (SKILL-05);
   - `evals/evals.json` parses, its `skill_name` is the folder, and it holds at least three
     cases, each with a unique integer `id`, a `prompt`, an `expected_output` and a non-empty
     list of `assertions`, none blank (SKILL-06);
   - the skill has a **template**, a file under its `templates/` or a `## Output` section, and
     at least one assertion **names it**: the path `templates/<file>` of one of its files, or the
     words `Output section` (SKILL-07).

   The gate reads no lock and exempts no skill: a vendored skill is held to the same bar
   (SKILL-08). Its companion exports its cases, and the step is blinded by them as every gate of
   the registry is.

2. **One owner per rule.** The new gate takes every rule decision 29 states.
   `verify:skill-frontmatter` keeps what a runtime needs to load a skill at all, a frontmatter
   that parses and a `name` that is its folder (SKILL-02); its description rules move to the new
   gate, where the 1,024-character limit becomes 500 and the presence of `USE WHEN:` and
   `DO NOT USE:` becomes SKILL-04 and SKILL-05; with no description rule left, it no longer
   reads `.claude/skills-lock.json`. `scripts/verify-skills.mjs` stops re-checking the name and
   the two triggers of the seven ticket skills, which the two general gates own, and keeps its
   `## CONTRACT` and `## Output` sections (TICKET-03). So the new gate **extends** the frontmatter
   check rather than replacing it: the parse and the name stay where they are, under their
   existing gate id.

3. **Every skill completed, none removed.** Each of the 35 gets a description within the bar,
   evals of at least three cases (two in its own work, asserting its Output section or template,
   and one that a sibling owns, asserting the hand-off), and an Output section where it has none.
   A core skill names only core siblings, so no prune leaves a dangling one. In the seven skills
   #108 edits (`arch`, `fractal-verify`, `component`, `screen`, `modify`, `validate-all`, `test`)
   this change touches only the frontmatter description and adds `evals/`, so the two branches
   merge cleanly; their Output sections land after #108 merges (Q2).

4. **The vendored skill**, `archify`, completed in place as one more recorded adaptation (Q1):
   its frontmatter description rewritten within the bar, listed in `adaptations` of
   `.claude/skills-lock.json` with the new SKILL.md hashes; `evals/evals.json` added as a file
   upstream does not have, recorded in the lock as a local addition. Its Output section exists.

5. **No prune leaves an incomplete skill** (SKILL-09): `scripts/prune-boundary.skills.test.mjs`
   prunes each capability with `template-maintainer`, and each preset's unchosen capabilities,
   and runs the gate over the skills that remain.

6. **The authoring skills teach the bar** (SKILL-10): `new-skill` writes the description, the
   evals and the Output section the gate asks; `improve-skill` audits them. The `skill-author`
   agent's text follows, its projections regenerated.

7. **The gate is a step** (SKILL-11): `verify:skill-completeness:test` and
   `verify:skill-completeness` in `.agents/contracts/gates.json` (core, repository stage) and in
   `package.json`; a row of `docs/code-standards.md` § 21, the rows of `docs/harness.md` and
   `docs/maps/global-map.md`, the scripts owned by core in `template.manifest.json`; the
   generated skill lists and `.claude/skill-registry.md` refreshed from the new descriptions; the
   parity row of #748 in `docs/INIT_AND_HARNESS_PLAN.md` closed by this change.

## Out of scope

- **Skill modules and `/init`'s module question** (the rest of decision 29): stage 5.1 and step
  6. This change completes the skills one by one; it does not group them.
- **Running the evals.** The gate reads their shape; whether a skill passes them is a model run,
  stage 5.1's "evals runnable". No gate reads whether an assertion is true, or whether the
  expected output is what the skill does.
- **The overlay mechanism of decision 22** (`.agents/skill-overlays/`, Certifipago #770): stage
  5.1. Q1 completes `archify` the way its existing adaptations are already recorded, and 5.1
  moves them into an overlay.
- **The skill folders of other runtimes**, and any skill outside `.claude/skills/`.
- **The template files that sit at a skill's root** (`general-plan.template.md`,
  `ticket-flow.template.md`, `release.template.md`, `ticket.template.md`): they stay where the
  skills and their checks read them; each of those skills has, or gets, an Output section.

## Open questions

- **Q1 — The vendored `archify`.** Its description is 740 characters, with no `USE WHEN:`, and it
  has no evals. Recommended: **complete it now as a recorded adaptation** (part 4). The runtime
  lists the description it reads from `SKILL.md`, so only that file can bring it within 500; the
  lock already records three adaptations of the same `SKILL.md` with their hashes, and decision
  22 allows an adaptation kept in a contract. The alternatives cost more: **leaving it to stage
  5.1** keeps the new gate red until then, or green only through an exemption, which the LAW "A
  check is never forced or skipped" forbids; **an overlay outside the vendored files now**
  (`.agents/skill-overlays/archify/`) cannot change what the runtime lists without the overlay
  projection stage 5.1 builds, so the gate would pass on a description no runtime reads.
  **Decided 2026-12-05 by the owner: as recommended.**
- **Q2 — The Output sections of the seven skills #108 edits.** Recommended: **add them after #108
  merges**, in a task that first merges `origin/main` into this branch (T8), with the gate step
  registered after it (T9), so `pnpm validate` is never red on this branch and the bodies never
  conflict. The alternatives: a `templates/` file now, which merges cleanly but which no line of
  the skill points to, so the agent that loads it never reads it; or an Output section appended
  now, which the constraint on those seven files rules out. If #108 has not merged when every
  other task is done, this change waits at T8 and says so. **Decided 2026-12-05 by the owner: as
  recommended.**

## Affected specs

- `openspec/specs/harness/skills` (new, prefix `SKILL`): added SKILL-01 to SKILL-11
- `openspec/specs/harness/ticket-flow`: modified TICKET-03

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
A quote is in English. A request written in another language is translated faithfully and
completely, and the date is marked with the language it came from:
- 2026-01-01 (translated from Spanish): "<the whole request, in English>"
-->
