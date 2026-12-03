# Code quality loop — score every merged change, turn each repeat into a check

> **Governs:** `.claude/skills/quality`, `.claude/skills/validate-all`
> **Verified against the code:** 2026-12-03 at `7b83d713`

The owner, 2026-12-02 (translated from Spanish): "What I am after is that the quality of the code
does not drop either, not only the final functionality or the quality of the product" and "The
code has to be evaluated constantly to see whether everything is fine and what to adjust so that
it works correctly, whether adjusting the linter (recommending it) or adjusting some rule in our
harness or related."

`pnpm validate` and native review are a floor: a change that passes them can still be harder to
read, less reused or worse tested than the code before it. Moving sessions to cheaper models
([model-selection.md](model-selection.md)) is only safe while that holds. This loop measures above
the floor, compares every week with a baseline, and turns each defect that repeats into a
proposed check. It proposes; it never edits a rule, a gate, a lint config or a skill
([AGENTS.md § A rule is not edited to fit the work](../AGENTS.md#a-rule-is-not-edited-to-fit-the-work--law)).

## The rubric

The `validator` agent, on its own tier, scores each merged pull request blind: it is told neither
the model nor the session that wrote it. Each dimension scores 0 (breaks its source), 1 (minor
drift) or 2 (meets it), with a file:line for every point lost.

| # | Dimension | Source of truth |
| --- | --- | --- |
| Q1 | A cold reader understands it | [AGENTS.md § Every change is architectural](../AGENTS.md#every-change-is-architectural--law), the `quality` skill |
| Q2 | It follows the code standards and the LAWs | [code-standards.md](code-standards.md), [AGENTS.md § The LAWs](../AGENTS.md#the-laws) |
| Q3 | It sits in the right layer and shape | [architecture/shared.md](architecture/shared.md), the `fractal-verify` skill |
| Q4 | It builds no more than its request or ticket needs | the request, ticket or living spec it cites |
| Q5 | It reuses what exists | [code-standards.md](code-standards.md) §0, [AGENTS.md § Look in `ui/` before creating a component](../AGENTS.md#look-in-ui-before-creating-a-component--law) |
| Q6 | Its tests assert the rule, can fail and go through the public interface | the `test` skill, [code-standards.md](code-standards.md) §9 |
| Q7 | It has no correctness defect | the `quality` group of `validator` |
| Q8 | Every comment it adds or keeps agrees with the code, and none only restates it | [code-standards.md](code-standards.md) §1.2 |

Recorded beside the score, from git and the review records: changed lines, new files against
edited files, and the native review findings raised on its commits.

## The cadence

- **Weekly** (Monday): score every pull request merged in the last 7 days, average each dimension
  per role and model, and compare with the baseline. A scheduled task on the owner's machine runs
  it; the project chooses where.
- **Baseline**: the same rubric over the pull requests merged in the two weeks before the project's
  sessions moved to Sonnet.
- **Step back**: when a role's average on any dimension sits below the baseline two weeks in a row,
  that role returns to Opus ([model-selection.md § Sessions](model-selection.md#sessions--model-effort-and-lifetime-per-role)).

## From a finding to a check

Every point lost is classified by what let it through. A finding that appears in two or more pull
requests is a pattern, and gets one proposal at its altitude:

| What let it through | The proposal |
| --- | --- |
| A shape a lint rule can match | a lint rule, local or from a plugin, with the count it would flag today |
| A gate that cannot see it | the change to that gate |
| A skill that emits it | the change to that skill's CONTRACT |
| A rule nobody owns | a row in [code-standards.md](code-standards.md) §21 with its owner |
| Judgment no check can hold | a line in the skill the writer loads, with an example |

The weekly report lists each proposal with its evidence and waits for the owner's word; a
proposal the owner accepts becomes a change, built and verified like any other.

## Not covered

- A pull request merged without a review record has no review findings to count.
- The scorer is a model: the same diff can lose a point in one run and not in the next. The loop
  reads averages and repeats, never one score.
- Whether the rubric itself is right is the owner's decision.
- The template ships the loop, not its schedule or its scores.
