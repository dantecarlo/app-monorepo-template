// ---------------------------------------------------------------------------
// What every hardening rule ships beside its verdict (harness/lint-rules
// LINT-12), run by ./index.test.mjs through `registerHardeningCases`. Each
// check collects its problems over the rules it is given, so a planted rule
// that breaks it is seen failing beside the real ones.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'

import { ESLint, Linter } from 'eslint'
import tseslint from 'typescript-eslint'

import { CONSTANT_CASE_CASES } from './constant-rules.cases.mjs'
import {
  ANCHOR_DROPPED,
  ARCH_SKILL_FILE,
  CODE_SPAN,
  ERROR_SEVERITY,
  FENCE,
  FIX_FIRST,
  HARDENING_LOCAL_RULES,
  HEADING,
  LITERAL_RECIPE_RULES,
  LITERAL_RECIPES_FILE,
  OTHER_RECIPES,
  PARSE_ERROR,
  PLACEMENT_SAMPLES,
  RECIPE_HEAD,
  RIGHT_MARK,
  STANDARDS_FILE,
  WRONG_MARK
} from './hardening.constant.mjs'
import localRules from './index.mjs'
import { LITERAL_KIND } from './literal.constant.mjs'
import { NO_LET_CASES } from './no-let.cases.mjs'
import {
  LOOP_FIXES,
  SEQUENTIAL_FIX,
  SEQUENTIAL_SHAPE
} from './no-loop.constant.mjs'

const ROOT = join(import.meta.dirname, '..')
const SAMPLE = 'apps/web/src/helpers/sample.helper.ts'
const PLANTED = 'planted'

// The invalid cases of each rule that fixes or suggests.
const FIX_CASES = {
  'constant-case': CONSTANT_CASE_CASES.invalid,
  'no-let': NO_LET_CASES.invalid
}

const hardeningRules = Object.fromEntries(
  HARDENING_LOCAL_RULES.map((name) => [name, localRules.rules[name]])
)

const lint = ({ code, filename = SAMPLE, name, rule }) =>
  new Linter({ cwd: ROOT }).verify(
    code,
    [
      {
        files: ['**/*.{mjs,ts,tsx}'],
        languageOptions: {
          ecmaVersion: 'latest',
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
          sourceType: 'module'
        },
        plugins: { local: { rules: { [name]: rule } } },
        rules: { [`local/${name}`]: 'error' }
      }
    ],
    { filename: join(ROOT, filename) }
  )

// What each message of a rule says, the loop rule's two parts filled in from
// its own table.
const messagesOf = ({ name, rule }) =>
  Object.entries(rule.meta.messages).flatMap(([id, text]) =>
    name === 'no-loop'
      ? [
          ...Object.values(LOOP_FIXES),
          { fix: SEQUENTIAL_FIX, shape: SEQUENTIAL_SHAPE }
        ].map(({ fix, shape }) => ({
          id,
          text: text.replace('{{shape}}', shape).replace('{{fix}}', fix)
        }))
      : [{ id, text }]
  )

const messageProblems = ({ rules }) =>
  Object.entries(rules).flatMap(([name, rule]) =>
    messagesOf({ name, rule }).flatMap(({ id, text }) => [
      ...(FIX_FIRST.test(text)
        ? []
        : [`${name}.${id} does not open with the fix`]),
      ...(CODE_SPAN.test(text) ? [] : [`${name}.${id} shows no code`])
    ])
  )

const placementProblems = ({ rules }) =>
  PLACEMENT_SAMPLES.flatMap(({ code, filename, rule, target }) => {
    const findings = lint({
      code,
      filename,
      name: rule,
      rule: rules[rule]
    })
    return findings.length === 1 &&
      findings[0].message.includes(`\`${target}\``)
      ? []
      : [`${rule} on ${filename} does not name ${target}`]
  })

// The problems of one fixed text: the fix must leave one finding less for
// each one it fixed, and nothing it could fix again.
const outputProblems = ({
  before,
  fixes,
  label,
  name,
  output,
  rule,
  ...file
}) => {
  const after = lint({ ...file, code: output, name, rule })
  return after.length === before.length - fixes
    ? []
    : [`${name}: "${label}" still reports ${after.length} finding(s)`]
}

const fixProblems = ({ casesOf, rules }) =>
  Object.entries(rules)
    .filter(([, { meta }]) => meta.fixable || meta.hasSuggestions)
    .flatMap(([name, rule]) =>
      (casesOf[name] ?? []).length === 0
        ? [`${name} declares a fix and no case proves it`]
        : casesOf[name].flatMap((item) => {
            const file = item.filename ? { filename: item.filename } : {}
            const before = lint({ ...file, code: item.code, name, rule })
            const shared = {
              ...file,
              before,
              label: item.name,
              name,
              rule
            }
            const suggested = item.errors.flatMap(
              ({ suggestions = [] }) => suggestions
            )
            return [
              ...(item.output
                ? outputProblems({
                    ...shared,
                    fixes: before.filter(({ fix }) => fix).length,
                    output: item.output
                  })
                : []),
              ...suggested.flatMap(({ output }) =>
                outputProblems({ ...shared, fixes: 1, output })
              )
            ]
          })
    )

const anchorOf = ({ title }) =>
  title.toLowerCase().replace(ANCHOR_DROPPED, '').replaceAll(' ', '-')

// The text of each section of the standards, by its anchor, up to the next
// heading.
const sectionsOf = ({ text }) => {
  const headings = [...text.matchAll(HEADING)]
  return new Map(
    headings.map(({ groups, index }, at) => [
      anchorOf({ title: groups.title }),
      text.slice(index, headings[at + 1]?.index)
    ])
  )
}

const recipeProblems = ({ recipes, skill, standards }) => {
  const sections = sectionsOf({ text: standards })
  return Object.entries(recipes).flatMap(([name, url]) => {
    const [file, anchor] = String(url).split('#')
    const section =
      file === STANDARDS_FILE ? sections.get(anchor) : undefined
    if (section === undefined) return [`${name} has no section at ${url}`]
    const fences = [...section.matchAll(FENCE)].map(
      ({ groups }) => groups.body
    )
    return [
      ...(section.includes(name) ? [] : [`${anchor} never names ${name}`]),
      ...(fences.some(
        (body) => body.includes(WRONG_MARK) && body.includes(RIGHT_MARK)
      )
        ? []
        : [`${anchor} holds no wrong and right fence for ${name}`]),
      ...(skill.includes(`${STANDARDS_FILE}#${anchor}`)
        ? []
        : [`${ARCH_SKILL_FILE} does not point to #${anchor}`])
    ]
  })
}

const literalKinds = new Set(Object.values(LITERAL_KIND))

const literalRules = Object.fromEntries(
  LITERAL_RECIPE_RULES.map((name) => [name, localRules.rules[name]])
)

// The ids of what the rule `name` reports in a recipe fence's file.
const reportedIn = ({ body, name, path, rule }) =>
  lint({ code: body, filename: path, name, rule }).map(
    ({ messageId }) => messageId
  )

// The repository's whole lint config, built once: a correct recipe passes it
// at the path it names, every rule's errors counted.
const repositoryLinter = { current: null }

const configErrorsIn = async ({ body, path }) => {
  repositoryLinter.current ??= new ESLint({ cwd: ROOT })
  const [result] = await repositoryLinter.current.lintText(body, {
    filePath: join(ROOT, path)
  })
  return result.messages
    .filter(({ severity }) => severity === ERROR_SEVERITY)
    .map(({ ruleId }) => ruleId ?? PARSE_ERROR)
}

// The problems of one kind's recipes: each is there, the rule reports the
// wrong one with that kind alone, and the whole config refuses nothing in
// the correct one.
const kindProblems = async ({ anchor, kind, name, recipes, rule }) => {
  const of = ({ mark }) =>
    recipes.filter((recipe) => recipe.kind === kind && recipe.mark === mark)
  const wrong = of({ mark: WRONG_MARK })
  const right = of({ mark: RIGHT_MARK })
  const refused = await Promise.all(right.map(configErrorsIn))
  return [
    ...(wrong.length > 0 ? [] : [`${anchor} has no wrong recipe for ${kind}`]),
    ...(right.length > 0 ? [] : [`${anchor} has no correct recipe for ${kind}`]),
    ...wrong.flatMap((recipe) => {
      const ids = reportedIn({ ...recipe, name, rule })
      return ids.length > 0 && ids.every((id) => id === kind)
        ? []
        : [`the wrong recipe for ${kind} is reported as [${ids.join(', ')}]`]
    }),
    ...refused
      .filter((ruleIds) => ruleIds.length > 0)
      .map((ruleIds) => `the correct recipe for ${kind} is refused by [${ruleIds.join(', ')}]`)
  ]
}

// harness/literals LIT-25: every kind a literal rule reports has, in the
// section of the doc its URL names, a wrong fence it reports with that kind
// alone and a correct fence the repository's whole config passes; the arch
// skill points to the section. `docs` holds the text of each doc by path.
const literalRecipeProblems = async ({ docs, rules, skill }) =>
  (
    await Promise.all(
      Object.entries(rules).map(async ([name, rule]) => {
        const [file, anchor] = String(rule.meta.docs.url).split('#')
        const section =
          docs[file] === undefined
            ? undefined
            : sectionsOf({ text: docs[file] }).get(anchor)
        if (section === undefined) {
          return [`local/${name} has no section at ${rule.meta.docs.url}`]
        }
        const recipes = [...section.matchAll(FENCE)].flatMap(({ groups }) => {
          const head = RECIPE_HEAD.exec(groups.body)
          return head ? [{ ...head.groups, body: groups.body }] : []
        })
        const kinds = Object.keys(rule.meta.messages).filter((id) =>
          literalKinds.has(id)
        )
        const problems = await Promise.all(
          kinds.map((kind) => kindProblems({ anchor, kind, name, recipes, rule }))
        )
        return [
          ...problems.flat(),
          ...(skill.includes(`${file}#${anchor}`)
            ? []
            : [`${ARCH_SKILL_FILE} does not point to ${file}#${anchor}`])
        ]
      })
    )
  ).flat()

// A recipes doc with a wrong recipe that names a constant, and a correct one
// the rule passes and another rule of the config refuses.
const plantedLiteralRecipes = [
  '## no-magic-value',
  '',
  '```ts',
  '// apps/web/src/helpers/sample.helper.ts',
  `// ${WRONG_MARK}: route-path`,
  'export const toItems = ({ router }) => router.push(ROUTE.ITEMS)',
  '```',
  '',
  '```ts',
  '// apps/web/src/helpers/sample.helper.ts',
  `// ${RIGHT_MARK}: number`,
  'export const pageEnd = ({ page }) => {',
  '  let end = page',
  '  return end',
  '}',
  '```',
  ''
].join('\n')

const readText = ({ path }) => readFileSync(join(ROOT, path), 'utf8')

// A rule that says only what is wrong, and whose fix changes nothing.
/** @type {import('eslint').Rule.RuleModule} */
const plantedRule = {
  create(context) {
    return {
      VariableDeclaration(node) {
        /** @type {import('eslint').Rule.ReportFixer} */
        const fix = (fixer) => fixer.insertTextAfter(node, ' ')
        context.report({ fix, messageId: 'bad', node })
      }
    }
  },
  meta: {
    fixable: 'code',
    messages: { bad: 'This declaration is not allowed.' },
    schema: [],
    type: 'problem'
  }
}

export const registerHardeningCases = () => {
  describe('what every hardening rule ships', () => {
    test('every hardening message names the fix and where it goes', () => {
      assert.deepEqual(messageProblems({ rules: hardeningRules }), [])
      assert.deepEqual(placementProblems({ rules: hardeningRules }), [])

      assert.deepEqual(
        messageProblems({ rules: { [PLANTED]: plantedRule } }),
        [
          'planted.bad does not open with the fix',
          'planted.bad shows no code'
        ]
      )
      assert.equal(
        placementProblems({
          rules: {
            'constant-placement': plantedRule,
            'type-placement': plantedRule
          }
        }).length,
        PLACEMENT_SAMPLES.length
      )
    })

    test('every hardening fix leaves code its rule no longer reports', () => {
      assert.deepEqual(
        fixProblems({ casesOf: FIX_CASES, rules: hardeningRules }),
        []
      )

      const rules = { [PLANTED]: plantedRule }
      assert.deepEqual(fixProblems({ casesOf: {}, rules }), [
        'planted declares a fix and no case proves it'
      ])
      assert.deepEqual(
        fixProblems({
          casesOf: {
            [PLANTED]: [
              {
                code: 'const a = 1',
                errors: [{ messageId: 'bad' }],
                name: 'kept',
                output: 'const a = 1 '
              }
            ]
          },
          rules
        }),
        ['planted: "kept" still reports 1 finding(s)']
      )
    })

    test('every hardening rule has its recipe, and the arch skill points to it', () => {
      const standards = readText({ path: STANDARDS_FILE })
      const recipes = {
        ...Object.fromEntries(
          Object.entries(hardeningRules).map(([name, { meta }]) => [
            `local/${name}`,
            meta.docs.url
          ])
        ),
        ...OTHER_RECIPES
      }
      assert.deepEqual(
        recipeProblems({
          recipes,
          skill: readText({ path: ARCH_SKILL_FILE }),
          standards
        }),
        []
      )

      assert.deepEqual(
        recipeProblems({
          recipes: {
            'local/gone': `${STANDARDS_FILE}#no-such-section`,
            'local/planted': `${STANDARDS_FILE}#planted`
          },
          skill: '',
          standards: '## Planted\n\nNo recipe here.\n'
        }),
        [
          `local/gone has no section at ${STANDARDS_FILE}#no-such-section`,
          'planted never names local/planted',
          'planted holds no wrong and right fence for local/planted',
          `${ARCH_SKILL_FILE} does not point to #planted`
        ]
      )
    })

    test('every literal rule has its recipe, and the arch skill points to it', async () => {
      assert.deepEqual(
        await literalRecipeProblems({
          docs: {
            [LITERAL_RECIPES_FILE]: readText({ path: LITERAL_RECIPES_FILE })
          },
          rules: literalRules,
          skill: readText({ path: ARCH_SKILL_FILE })
        }),
        []
      )
    })

    test('a wrong recipe the literal rules do not report with its kind fails', async () => {
      const problems = await literalRecipeProblems({
        docs: { [LITERAL_RECIPES_FILE]: plantedLiteralRecipes },
        rules: literalRules,
        skill: ''
      })
      assert.ok(problems.includes('the wrong recipe for route-path is reported as []'))
    })

    test('a correct recipe another rule of the config refuses fails', async () => {
      const problems = await literalRecipeProblems({
        docs: { [LITERAL_RECIPES_FILE]: plantedLiteralRecipes },
        rules: literalRules,
        skill: ''
      })
      assert.ok(
        problems.some(
          (problem) =>
            problem.startsWith('the correct recipe for number is refused by [') &&
            problem.includes('local/no-let')
        ),
        problems.join('\n')
      )
    })

    test('a refused literal kind with no recipe fails', async () => {
      const problems = await literalRecipeProblems({
        docs: { [LITERAL_RECIPES_FILE]: plantedLiteralRecipes },
        rules: literalRules,
        skill: ''
      })
      assert.ok(problems.includes('no-magic-value has no wrong recipe for storage-key'))
      assert.ok(
        problems.includes(
          `${ARCH_SKILL_FILE} does not point to ${LITERAL_RECIPES_FILE}#no-magic-value`
        )
      )
    })
  })
}
