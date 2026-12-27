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

import { gate as keysGate, usesOf } from '../scripts/verify-i18n-keys.mjs'
import { readArchitecture } from './architecture.detect.mjs'
import { lintFixtureMessages } from './eslint-config.cases.mjs'
import { catalogOwnerOf } from './literal-destination.detect.mjs'
import { readLiteralsContract } from './literals-contract.detect.mjs'
import { layoutFor } from './literals-root.detect.mjs'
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

// A screen fence that names a key outside the screen's owner path
// (harness/literals LIT-24).
const plantedKey = [
  '```tsx',
  '// apps/{app}/src/screens/Items/Items.screen.tsx',
  "import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'",
  'export const ItemsScreen = () => {',
  '  const { t } = useAppTranslator()',
  "  return <h1>{t({ key: 'items.title' })}</h1>",
  '}',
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

// harness/literals LIT-24: the catalog keys the fences of `skills` name,
// judged by the keys gate as if each fence's block existed and its keys
// filled the catalogs, each finding led by the fences that name its key.
const keyProblems = ({ skills }) => {
  const layout = layoutFor({ root: ROOT })
  const { contract } = readLiteralsContract({ root: ROOT })
  const named = Object.entries(skills).flatMap(([skill, text]) =>
    [...text.matchAll(SCAFFOLD_FENCE)].flatMap(({ groups }, at) => {
      const path = SCAFFOLD_PATH.exec(groups.body)?.groups.path
      if (path === undefined) return []
      const file = fixturePathOf({ path })
      const owner = catalogOwnerOf({ layout, path: file })
      return usesOf({ text: fill({ text: groups.body }) }).keys.map((key) => ({
        key,
        label: `${skill} fence ${at + 1}`,
        owner,
        path: file
      }))
    })
  )
  const keys = [...new Set(named.map(({ key }) => key))].sort()
  const blocks = named.reduce((held, { owner }) => {
    if (owner === null) return held
    const [layer, block, ...child] = owner.split('.')
    const names = [block, ...(child.length > 0 ? [[block, ...child].join('.')] : [])]
    return new Map([...held, [layer, new Set([...(held.get(layer) ?? []), ...names])]])
  }, new Map())
  const findings = keysGate.run({
    architecture: readArchitecture({ root: ROOT }),
    blocks,
    contract,
    contractFindings: [],
    headsBy: new Map(),
    holders: new Map(keys.map((key) => [key, [contract.catalogs]])),
    keys,
    namedBy: new Map(
      keys.map((key) => [
        key,
        named.filter((use) => use.key === key).map(({ owner, path }) => ({ owner, path }))
      ])
    )
  })
  return findings.map(({ detail, key }) => {
    const labels = [...new Set(named.filter((use) => use.key === key).map(({ label }) => label))]
    return `${labels.join(', ')}: ${detail}`
  })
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

    // harness/literals LIT-24: the keys gate over the keys the fences name.
    test('every scaffolding skill fence names its catalog keys under their owner', () => {
      assert.deepEqual(keyProblems({ skills: repositorySkills() }), [])
    })

    test('a scaffolding fence that writes a key outside its owner fails the golden test', () => {
      const problems = keyProblems({ skills: { planted: plantedKey } })
      assert.equal(problems.length, 1)
      assert.match(
        problems[0],
        /^planted fence 1: items\.title: its root `items` is neither a block layer .*: move it to `screens\.Items\.title`/u
      )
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
