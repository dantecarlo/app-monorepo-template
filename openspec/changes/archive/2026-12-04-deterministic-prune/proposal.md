# Proposal: a deterministic prune, marked by the init's choices

> **Status:** archived — 2026-12-04

## Why

`/init` will turn a set of choices into a project by deleting what was not chosen
(`docs/INIT_AND_HARNESS_PLAN.md`: "The interview writes only data (an answers file); a
deterministic executor turns that data into files"). The marks it will read already exist: every
file has an owner in `template.manifest.json`, and a file another owner keeps holds a
capability's lines between `region <capability>` markers (`docs/manifest.md` § Regions). Three
things measured on 2026-12-04 at `37018eb0` show the marks are not yet enough for a program to
apply them with no judgment:

1. **A mark cannot name two choices.** A region names one capability and regions do not nest,
   so a passage that only holds while two capabilities are both chosen (a web file of `i18n`,
   `cloudflare` or `sentry`) cannot be marked. DOCDRIFT-07 works around it by writing such a path
   without backticks, which takes it out of every check: a scan of the docs, skills and living
   specs found 45 app file paths written that way, inside a region, in 7 files (28 of them in
   `docs/maps/global-map.md`).
2. **A mark drawn too wide is not caught.** The doc-drift change put the whole header of six
   living specs inside a region, where one `Derived from` citation belonged: the prune of
   `template-maintainer`, which `/init` always applies, leaves `harness/dependency-seams`,
   `harness/mcp`, `harness/process-reaper`, `harness/updaters` and `packages/tooling` with no
   `Governs`, `ID prefix` or `Verified` line, and the prune of `e2e-playwright` leaves
   `apps/mobile` with no `ID prefix`. `scripts/prune-boundary.docs.test.mjs` passes, because it
   checks only that the cited paths that remain exist, and the dropped header took its citation
   with it.
3. **What the prune leaves is checked one capability at a time, and only partly.** The test prunes
   each capability alone; the presets (`full`, `web-only`, `mobile-only`), which are what `/init`
   offers, prune several at once and are never checked. No check reads whether a kept spec still
   has its header, a kept doc its anchor, or a generated table its regeneration (the
   screen-templates catalog keeps a pruned app's column until `pnpm docs:generate` runs).

The owner's words, verbatim:

- 2026-12-04 (translated from Spanish): "And can't we mark each section of code with the different
  choices that are made in the init? That way it is known exactly what to do and what not; make it
  as deterministic as possible."
- 2026-12-04 (translated from Spanish): "I mean, keep marking the user's choices, and at the end
  they are stacked and only what was not marked is deleted, and that's it: something that
  literally does not need an AI but can be enhanced with one."
- 2026-12-04 (translated from Spanish): "yes, I approve it"
- 2026-12-04 (translated from Spanish): "I approve it" (the approval of this proposal, its deltas and
  its tasks, which starts the build)
- 2026-12-04 (translated from Spanish): "And as we do things in the template, this must be marked
  mandatorily, to know what to prune and what we have."

## What changes

1. **A region names the choices that keep it.** `region <a>+<b>` holds lines that stay only while
   every capability it names is chosen; the prune of any of them drops it. A condition is written
   one way (distinct, sorted, declared capabilities; `endregion` repeats it), and a breach is a
   finding of `verify:manifest:coverage`, as a broken marker is today. Regions still do not nest.
   Lands in `scripts/manifest-owners.mjs`, with `docs/manifest.md` § Regions and
   `openspec/README.md` § 2.2.
2. **The selection decides the text.** One pure function keeps, for a set of chosen capabilities,
   the lines outside every region and the regions whose condition the set meets; dropping one
   capability is that function with the capability left out. This is the rule the executor of
   Stage 6.2 applies; nothing else decides what a file keeps.
3. **`pnpm prune:plan <preset | capability…>`** prints, read only, what a selection removes: every
   file, every region (file, lines, condition), every registry entry and every gate step. It is
   the plan step of the Stage 6.2 executor, and the answer to "what does this choice take".
4. **Every path is cited in backticks.** The DOCDRIFT-07 exception for a path two prunes remove
   goes: the 45 citations move into regions whose condition names both capabilities, and are
   checked like every other.
5. **What a prune leaves passes every documentation check, for every selection `/init` offers.**
   `scripts/prune-boundary.docs.test.mjs` prunes each capability alone with `template-maintainer`,
   and each preset's complement with it, and over what remains checks that every cited path
   exists, every kept living spec passes the spec format `verify:specs` reads, every kept doc in
   scope keeps its anchor, and every generator runs over it with no finding, so that
   `pnpm docs:generate` there leaves `pnpm docs:generate:check` green. The screen-templates generator takes the apps it reads, every app present by
   default, so the test needs no copy of the tree. The six spec headers are corrected, test first:
   only the citation of the pruned document sits in the region.
6. **Marking is mandatory, held by the gate.** A file with no owner already fails
   `verify:manifest:coverage`. With part 5, a line added to a shared file that names or cites a
   capability's files outside a region the capability's condition names fails
   `prune-boundary:test`, a step of the gate, for the selection that removes it. `docs/manifest.md`
   says so where it explains how to add to the template.
7. **The plan records what the executor must do with it.** `docs/INIT_AND_HARNESS_PLAN.md`
   Stage 6.2 states the executor's order: read the answers' selection, delete the files of the
   unchosen capabilities, keep the text the selection decides (part 2), apply the remaining verbs,
   then run `pnpm docs:generate`; done when the selection passes `pnpm validate` on a scratch
   clone.

## Out of scope

- The executor and `/init` themselves (Stage 6.2 and 6.3): this change gives them the marks, the
  rule and the plan, and applies nothing to a real tree.
- Choices that are values, not code to keep or delete (the merge policy, the workflow, owners,
  deploy targets): `/init` writes them into contract files through their schemas, which the code
  reads; marking code for them would be a second copy of the rule.
- Prose that names a capability without citing one of its files (a stack row that says Next.js):
  no gate reads a sentence, so it stays with review, and with the region its author puts it in.
- A living spec of the whole manifest engine: the new spec governs `scripts/manifest-owners.mjs`
  and the plan command; `scripts/manifest.mjs` (the verbs, claims and coverage) keeps its doc.
- Running `pnpm validate` on a pruned scratch clone per preset: Stage 6.3's done condition.

## Affected specs

- `openspec/specs/harness/manifest` (new, prefix `MANIFEST`): added MANIFEST-01 to MANIFEST-05
- `openspec/specs/harness/doc-drift`: modified DOCDRIFT-07, DOCDRIFT-09
- `openspec/specs/packages/tooling`: modified TOOLING-20
- `openspec/specs/harness/screen-templates`: modified TMPL-01

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
-->
