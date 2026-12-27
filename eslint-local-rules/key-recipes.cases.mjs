// ---------------------------------------------------------------------------
// The recipes of the keys gate (harness/literals LIT-25), run by
// ./index.test.mjs through `registerKeyRecipeCases`: the gate's section of
// the literal recipes doc holds, for each kind it reports, a wrong and a
// correct recipe. A recipe is the fences of one kind and one mark, judged
// together by the gate as one planted tree: a `.json` fence is a catalog, any
// other a file that names keys. The gate reports the wrong recipe with its
// kind alone and the correct one with nothing, and every reader of a correct
// recipe passes the repository's whole lint config.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'

import { filesKeysContext, gate } from '../scripts/verify-i18n-keys.mjs'
import { KEY_RULE, RECIPES_URL } from '../scripts/verify-i18n-keys.constant.mjs'
import { configErrorsIn, sectionsOf } from './hardening.cases.mjs'
import {
  ARCH_SKILL_FILE,
  FENCE,
  RECIPE_HEAD,
  RIGHT_MARK,
  WRONG_MARK
} from './hardening.constant.mjs'

const ROOT = join(import.meta.dirname, '..')

const CATALOG_FENCE = /\.json$/u

const readText = ({ path }) => readFileSync(join(ROOT, path), 'utf8')

// The rules the gate reports over the fences of one recipe.
const reportedBy = ({ fences }) => {
  const catalogs = fences
    .filter(({ path }) => CATALOG_FENCE.test(path))
    .map(({ body, path }) => ({ path, shape: JSON.parse(body.replace(RECIPE_HEAD, '')) }))
  const readers = fences
    .filter(({ path }) => !CATALOG_FENCE.test(path))
    .map(({ body, path }) => ({ path, text: body }))
  return gate
    .run(filesKeysContext({ catalogs, readers, root: ROOT }))
    .map((finding) => finding.rule ?? String(finding))
}

const kindProblems = async ({ anchor, kind, recipes }) => {
  const of = ({ mark }) =>
    recipes.filter((recipe) => recipe.kind === kind && recipe.mark === mark)
  const wrong = of({ mark: WRONG_MARK })
  const right = of({ mark: RIGHT_MARK })
  const wrongRules = wrong.length > 0 ? reportedBy({ fences: wrong }) : []
  const rightRules = right.length > 0 ? reportedBy({ fences: right }) : []
  const refused = await Promise.all(
    right.filter(({ path }) => !CATALOG_FENCE.test(path)).map(configErrorsIn)
  )
  return [
    ...(wrong.length > 0 ? [] : [`${anchor} has no wrong recipe for ${kind}`]),
    ...(right.length > 0 ? [] : [`${anchor} has no correct recipe for ${kind}`]),
    ...(wrong.length > 0 &&
    !(wrongRules.length > 0 && wrongRules.every((rule) => rule === kind))
      ? [`the wrong recipe for ${kind} is reported as [${wrongRules.join(', ')}]`]
      : []),
    ...(rightRules.length > 0
      ? [`the correct recipe for ${kind} is reported as [${rightRules.join(', ')}]`]
      : []),
    ...refused
      .filter((ruleIds) => ruleIds.length > 0)
      .map((ruleIds) => `the correct recipe for ${kind} is refused by [${ruleIds.join(', ')}]`)
  ]
}

// harness/literals LIT-25: every kind the keys gate reports has its recipes
// in the section its report names, and the arch skill points to it. `docs`
// holds the text of each doc by path.
const keyRecipeProblems = async ({ docs, skill }) => {
  const [file, anchor] = RECIPES_URL.split('#')
  const section =
    docs[file] === undefined ? undefined : sectionsOf({ text: docs[file] }).get(anchor)
  if (section === undefined) return [`verify:i18n-keys has no section at ${RECIPES_URL}`]
  const recipes = [...section.matchAll(FENCE)].flatMap(({ groups }) => {
    const head = RECIPE_HEAD.exec(groups.body)
    return head ? [{ ...head.groups, body: groups.body }] : []
  })
  const problems = await Promise.all(
    Object.values(KEY_RULE).map((kind) => kindProblems({ anchor, kind, recipes }))
  )
  return [
    ...problems.flat(),
    ...(skill.includes(RECIPES_URL) ? [] : [`${ARCH_SKILL_FILE} does not point to ${RECIPES_URL}`])
  ]
}

// A section whose wrong recipe for `owner` names a key its owner holds.
const plantedKeyRecipes = [
  '## verify-i18n-keys',
  '',
  '```tsx',
  '// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx',
  `// ${WRONG_MARK}: owner`,
  "export const EMPTY = t({ key: 'ui.EmptyNote.empty' })",
  '```',
  ''
].join('\n')

export const registerKeyRecipeCases = () => {
  describe('the recipes of the keys gate', () => {
    test('the keys gate has its recipes, and the arch skill points to them', async () => {
      const [file] = RECIPES_URL.split('#')
      assert.deepEqual(
        await keyRecipeProblems({
          docs: { [file]: readText({ path: file }) },
          skill: readText({ path: ARCH_SKILL_FILE })
        }),
        []
      )
    })

    test('a wrong key recipe the keys gate does not report with its kind fails', async () => {
      const [file] = RECIPES_URL.split('#')
      const problems = await keyRecipeProblems({
        docs: { [file]: plantedKeyRecipes },
        skill: ''
      })
      assert.ok(problems.includes('the wrong recipe for owner is reported as []'), problems.join('\n'))
      assert.ok(problems.includes('verify-i18n-keys has no correct recipe for owner'))
      assert.ok(problems.includes('verify-i18n-keys has no wrong recipe for unused'))
      assert.ok(problems.includes(`${ARCH_SKILL_FILE} does not point to ${RECIPES_URL}`))
    })
  })
}
