// ---------------------------------------------------------------------------
// The golden test of the scaffolding skills (harness/lint-rules LINT-13), run
// by ./index.test.mjs through `registerScaffoldCases`: every fence of code a
// skill shows is a whole file that names its path, and it draws no finding
// of the hardening rules once its placeholders hold a name. An agent copies
// these fences, so its first write passes.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'

import { lintFixtureMessages } from './eslint-config.cases.mjs'
import { HARDENING_RULES } from './rule-sets.constant.mjs'
import {
  SCAFFOLD_APPS,
  SCAFFOLD_FENCE,
  SCAFFOLD_NAMES,
  SCAFFOLD_PATH,
  SCAFFOLD_SKILLS
} from './scaffolds.constant.mjs'

const ROOT = join(import.meta.dirname, '..')

const plantedBad = [
  '```typescript',
  '// apps/{app}/src/components/{Name}/{Name}.component.tsx',
  'export interface I{Name} {',
  '  label: string',
  '}',
  '',
  'export const read{Name} = ({ label }: I{Name}) => {',
  '  let text = label',
  '  text = text.trim()',
  '  return text',
  '}',
  '```'
].join('\n')

// A screen fence with a literal of each rule of the literal family that the
// golden test reads (harness/literals LIT-24).
const plantedLiterals = [
  '```tsx',
  '// apps/{app}/src/screens/{Name}/{Name}.screen.tsx',
  "import { Button } from '@/components/ui/Button'",
  'export const {Name}Screen = () => <Button label="Save" tone="#ff0000" variant="primary" />',
  '```'
].join('\n')

const plantedNameless = [
  '```tsx',
  'export const {Name} = () => null',
  '```'
].join('\n')

// LINT-03 is a rule of React's set, and a fence that does not parse is
// reported under no rule.
const OWN_RULES = new Set([
  ...Object.keys(HARDENING_RULES),
  'local/no-jsx-spread',
  null
])

// The rules of the literal family the golden test holds the fences to.
const LITERAL_RULES = new Set([
  'local/no-magic-value',
  'local/no-ui-literal',
  'local/style-token-values'
])

const fill = ({ text }) =>
  Object.entries(SCAFFOLD_NAMES).reduce(
    (filled, [name, value]) => filled.replaceAll(`{${name}}`, value),
    text
  )

// The path a fence is linted as: its own, in the fixture app of its framework.
const fixturePathOf = ({ path }) => {
  const app = Object.keys(SCAFFOLD_APPS).find((prefix) =>
    path.startsWith(prefix)
  )
  return fill({
    text: app ? path.replace(app, SCAFFOLD_APPS[app]) : path
  })
}

const fenceProblems = async ({ body, label, rules }) => {
  const path = SCAFFOLD_PATH.exec(body)?.groups.path
  if (path === undefined)
    return [`${label} names no file in its first line`]

  const file = fixturePathOf({ path })
  const [{ messages }] = await lintFixtureMessages({
    paths: [file],
    texts: { [file]: fill({ text: body }) }
  })
  return messages
    .filter(({ ruleId }) => rules.has(ruleId))
    .map(
      ({ line, message, ruleId }) =>
        `${label} (${path}) line ${line}: ${ruleId ?? message}`
    )
}

// The findings of `rules` in every fence of `skills`, the hardening rules by
// default.
const scaffoldProblems = async ({ rules = OWN_RULES, skills }) => {
  const fences = Object.entries(skills).flatMap(([skill, text]) =>
    [...text.matchAll(SCAFFOLD_FENCE)].map(({ groups }, at) => ({
      body: groups.body,
      label: `${skill} fence ${at + 1}`,
      rules,
      skill
    }))
  )
  const bare = Object.keys(skills)
    .filter((name) => !fences.some(({ skill }) => skill === name))
    .map((name) => `${name} shows no code`)
  return [
    ...bare,
    ...(await Promise.all(fences.map(fenceProblems))).flat()
  ]
}

const repositorySkills = () =>
  Object.fromEntries(
    SCAFFOLD_SKILLS.map((name) => [
      name,
      readFileSync(join(ROOT, '.claude/skills', name, 'SKILL.md'), 'utf8')
    ])
  )

export const registerScaffoldCases = () => {
  describe('the scaffolding skills', () => {
    test('every scaffolding skill fence passes the hardening rules', async () => {
      assert.deepEqual(await scaffoldProblems({ skills: repositorySkills() }), [])
    })

    // harness/literals LIT-24: the literal family over the same fences.
    test('every scaffolding skill fence passes the literal rules', async () => {
      assert.deepEqual(
        await scaffoldProblems({ rules: LITERAL_RULES, skills: repositorySkills() }),
        []
      )
    })

    test('a scaffolding fence that breaks a literal rule fails the golden test', async () => {
      const problems = await scaffoldProblems({
        rules: LITERAL_RULES,
        skills: { planted: plantedLiterals }
      })
      const fence =
        'planted fence 1 (apps/{app}/src/screens/{Name}/{Name}.screen.tsx)'
      assert.deepEqual(problems.sort(), [
        `${fence} line 3: local/no-magic-value`,
        `${fence} line 3: local/no-ui-literal`,
        `${fence} line 3: local/style-token-values`
      ])
    })

    test('a scaffolding fence that breaks a hardening rule fails the golden test', async () => {
      const problems = await scaffoldProblems({
        skills: { prose: 'No code.', planted: plantedBad }
      })
      const fence =
        'planted fence 1 (apps/{app}/src/components/{Name}/{Name}.component.tsx)'
      assert.deepEqual(problems, [
        'prose shows no code',
        `${fence} line 2: local/type-placement`,
        `${fence} line 7: local/no-let`
      ])
    })

    test('a scaffolding fence that names no file fails closed', async () => {
      assert.deepEqual(
        await scaffoldProblems({ skills: { planted: plantedNameless } }),
        ['planted fence 1 names no file in its first line']
      )
    })
  })
}
