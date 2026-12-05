---
name: new-skill
description: >-
  USE WHEN: "create skill", "new skill [name]", "author skill for [task]", "write a skill that
  does [X]", "add a skill for [domain]". Authoring guide for a new template skill: a bare-name
  frontmatter, a description within the 500-character bar, LLM-first steps, an Output section
  and the evals that assert it. DO NOT USE: auditing or improving a skill that exists (use
  `improve-skill`), or rebuilding the skill index (use `registry`).
---

# New Skill

> A skill is a persistent, reusable instruction set for the LLM.
> It must be LLM-first: clear steps, concrete patterns, decision trees — not vague prose.
>
> Template convention: bare `name:` — no plugin namespace prefix. Use `arch` not
> `project:arch`. Two words: `fix-test`, `new-skill` — all lowercase kebab-case.

---

## Step 0 — Collect Requirements

Confirm or infer:

1. **Skill name** — bare kebab-case: `create-widget`, not `project:create-widget`
2. **Trigger description** — when should this skill fire? (USE WHEN list)
3. **What it produces** — one sentence: "Generates X files following Y conventions"
4. **The steps** — what must the LLM do, in order?
5. **Code patterns** — what does the output look like? (snippets are required)
6. **Project scope** — does it apply to both web and mobile?

---

## SKILL.md Structure

```markdown
---
name: {skill-name}          # bare kebab-case — NO plugin: prefix
description: >-
  USE WHEN: "create component", "new component [name]". One sentence on what it does.
  DO NOT USE: the case another skill owns (use `other-skill`).
---

# {Skill Title}

> One-line context. Which other skill to read first (if any).

---

## Pre-flight Checklist

Before starting:

1. Read the source file.
2. Check existing patterns.

---

## Decision Tree (if the skill has branching paths)

\`\`\`
Is X true?
├── YES → do A
└── NO → is Y true?
    ├── YES → do B
    └── NO  → do C
\`\`\`

---

## Step N — {Step Name}

{Description of what to do.}

\`\`\`typescript
// Arrow const, no-semi, I-prefix interfaces, alias imports
export const {Name} = ({ label }: I{Name}) => {
  // ...
}
\`\`\`

Rules:

- Bullet list of constraints for this step

---

## After {Skill Name}

- [ ] Verification step 1
- [ ] Run `pnpm typecheck`

---

## DO vs DON'T

| DO                        | DON'T                   |
| ------------------------- | ----------------------- |
| Concrete correct behavior | Concrete wrong behavior |

---

## Common Mistakes

1. Mistake description and fix.

---

## Output

\`\`\`text
{Label}: {value}
\`\`\`
```

---

## Frontmatter Rules

```yaml
---
name: {skill-name}         # bare kebab-case — no plugin: prefix
description: >-            # folded block: a plain value cannot hold ": "
  USE WHEN: "a phrase the user types", "another phrase". What the skill does, in one
  sentence. DO NOT USE: the case another skill owns (use `other-skill`).
---
```

- `name`: bare kebab-case — `arch`, `component`, `fix-test`. `pnpm verify:skill-frontmatter`
  fails a frontmatter that does not parse or a `name` that is not the folder
- `description`, at most 500 characters once parsed, in this order (the bar
  `scripts/verify-skill-completeness.mjs` holds):
  1. `USE WHEN:` and the user's own phrases, each double-quoted, with no full stop and space
     inside a phrase: the description leads with the words a user types
  2. one sentence saying what the skill does: the generated skill lists show it as the summary
  3. `DO NOT USE:` and the cases another skill owns, naming at least one installed sibling in
     backticks. A core skill names only core skills, never one an optional capability owns,
     which a project may prune
- `pnpm verify:skill-completeness` fails a description that misses any of the three or runs past
  500 characters
- Template convention: no `plugin:` or namespace prefix in `name:`

---

## Writing LLM-First Instructions

**Good**: decision trees, ordered steps, code snippets with `{Placeholder}` variables,
explicit rules ("Arrow const — no `function` keyword"), DO/DON'T table.

**Bad**: prose about what the skill "aims to achieve", vague "follow best practices",
or instructions that require the LLM to infer obvious steps.

Every step must answer: "What exactly does the LLM write/generate/check here?"

All code snippets must follow template conventions:
- Arrow const — no `function` keyword
- No semicolons
- Single quotes
- `@/` or `@app/*` alias imports — no relative paths
- `I{Name}` for interfaces, `{Name}Type` for type aliases, `{Name}Enum` for enums

---

## The Output Section and the Evals

A skill is complete only with both (decision 29); `pnpm verify:skill-completeness` fails one
that lacks either.

- **The Output section**: a level-two heading whose first word is `Output`, outside any code
  fence, that states the shape of what the skill hands back, as labelled lines in a fenced
  `text` block. A skill that writes a document from a template may keep that template in its
  `templates/` folder instead.
- **`evals/evals.json`**, in the skill's folder: `skill_name` is the folder, and `evals` holds at
  least three cases, each with a unique integer `id`, a `prompt` in the user's words, an
  `expected_output` and `assertions`, none blank, plus `files: []`:
  - two or more cases of the skill's own work, each with three to six assertions a reader can
    check against the transcript or the files;
  - one case its `DO NOT USE:` sends elsewhere, asserting that the reply names that sibling and
    does not do its work;
  - at least one assertion names the template: the words `Output section`, or the path
    `templates/<file>` of one of its template files.
- Format it with `pnpm exec prettier --write`.

---

## Step-by-Step: What to Generate

1. Create the directory: `.claude/skills/{skill-name}/`
2. Write `SKILL.md` with correct frontmatter and content, ending with its Output section
3. Write `evals/evals.json` (§ The Output Section and the Evals), then run
   `pnpm verify:skill-completeness` and `pnpm verify:skill-frontmatter`; both exit 0
4. Add the skill's row to the phase table of the `AGENTS.md` Router it belongs to: what the task means, the skill, and the `pnpm` script that validates it (or `review`); `pnpm verify:router-coverage` fails a skill with no row
5. Run `registry` to regenerate `.claude/skill-registry.md`
6. Commit the skill, its evals, its Router row and the registry with a `feat(skills):`
   conventional commit

---

## Quality Checklist (before finalizing)

- [ ] `name:` is bare kebab-case (no plugin: prefix)
- [ ] `description` opens with `USE WHEN:` and quoted user phrases, then what it does, then
      `DO NOT USE:` naming an installed sibling, within 500 characters
- [ ] An Output section, and `evals/evals.json` with three or more cases, one assertion naming
      the template (`pnpm verify:skill-completeness`)
- [ ] Every step has a code snippet in template conventions (arrow-only, no-semi)
- [ ] Decision trees for branching paths
- [ ] DO/DON'T table covers 3–5 most common mistakes
- [ ] Post-checklist items include runnable commands (`pnpm typecheck`, etc.)
- [ ] No vague prose — every instruction is executable by the LLM
- [ ] A Router row in `AGENTS.md` names the skill (`pnpm verify:router-coverage`)
- [ ] `registry` updated and committed alongside the new skill

---

## Output

After the skill is written, reply with these lines, then stop:

```text
Skill: <name> — .claude/skills/<name>/SKILL.md
Description: <N> characters; DO NOT USE names <siblings>
Evals: <N> cases; the template asserted: <Output section | templates/<file>>
Router: the <phase> row of AGENTS.md
Gates: verify:skill-completeness exit <code> · verify:skill-frontmatter exit <code> · verify:router-coverage exit <code>
```
