#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-skill-completeness — every skill that ships is complete.
//
// Decision 29 of docs/INIT_AND_HARNESS_PLAN.md, the owner's, is the bar: a
// skill is found by its description, proven by its evals and recognised by
// the shape of what it hands back. A skill missing one of them is completed,
// never removed. So every folder under `.claude/skills/` is held to:
//
//   - a `SKILL.md` (SKILL-01);
//   - a description of at most 500 characters once parsed (SKILL-03);
//   - that leads with the user's words: `USE WHEN:` and a double-quoted
//     phrase first, then the sentence the docs generator's `summaryOf` reads
//     as what the skill does (SKILL-04);
//   - that names, after `DO NOT USE:`, a sibling skill in backticks, every
//     backticked word of skill-name shape there being an installed skill
//     (SKILL-05);
//   - an `evals/evals.json` whose `skill_name` is the folder, with at least
//     three cases, each with a unique integer `id`, a `prompt`, an
//     `expected_output` and assertions, none blank (SKILL-06);
//   - a template, a file under `templates/` or an Output section, that an
//     assertion names: `templates/<file>`, or the words `Output section`
//     (SKILL-07).
//
// A vendored skill is held to the same bar, so this gate reads no lock
// (SKILL-08). The frontmatter is read by `readSkillFields`, the reader of
// verify-skill-frontmatter, which owns the parse and the name: a frontmatter
// that does not parse is that gate's finding, and this one judges the rest.
//
// `run` is pure: it decides on the files `collectContext` gathers.
//
// Usage:
//   node scripts/verify-skill-completeness.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { summaryOf } from './docs-generators/inventories.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'
import { readSkillFields } from './verify-skill-frontmatter.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT_FLAG = '--root'
const NOT_FOUND = -1
const SKILLS_ROOT = '.claude/skills'
const SKILL_FILE = 'SKILL.md'
const EVALS_FILE = 'evals/evals.json'
const TEMPLATES_FOLDER = 'templates'
const DESCRIPTION_LIMIT = 500
const MINIMUM_CASES = 3
const DO_NOT_USE = 'DO NOT USE:'
const OUTPUT_WORDS = 'Output section'
const LEADS_WITH_WORDS = /^USE WHEN:\s*"/u
const BACKTICKED = /`([^`]+)`/gu
const SKILL_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u
const FENCE = /^\s*(?:```|~~~)/u
const OUTPUT_HEADING = /^##\s+Output(?:\s|$)/u
const LINE_BREAK = /\r?\n/u
const CASE_TEXTS = ['prompt', 'expected_output']

export const FINDING_KIND = Object.freeze({
  description: 'description',
  evals: 'evals',
  lead: 'lead',
  length: 'length',
  sibling: 'sibling',
  skill: 'skill',
  template: 'template'
})

const characters = ({ text }) => [...text].length

const formatCount = ({ count }) => count.toLocaleString('en-US')

const finding = ({ detail, kind, path }) => ({
  detail: `${path}: ${detail}`,
  kind,
  path
})

const isText = ({ value }) => typeof value === 'string' && value.trim() !== ''

// The backticked words of skill-name shape after DO NOT USE:, in order.
const namedAfterDoNotUse = ({ description }) =>
  [...description.slice(description.indexOf(DO_NOT_USE)).matchAll(BACKTICKED)]
    .map((match) => match[1])
    .filter((name) => SKILL_NAME.test(name))

const judgeSiblings = ({ description, folder, installed, path }) => {
  if (!description.includes(DO_NOT_USE)) {
    return [
      finding({
        detail: `its description has no ${DO_NOT_USE}`,
        kind: FINDING_KIND.sibling,
        path
      })
    ]
  }
  const others = namedAfterDoNotUse({ description }).filter(
    (name) => name !== folder
  )
  if (others.length === 0) {
    return [
      finding({
        detail: `its ${DO_NOT_USE} names no sibling skill in backticks`,
        kind: FINDING_KIND.sibling,
        path
      })
    ]
  }
  return [...new Set(others)]
    .filter((name) => !installed.has(name))
    .map((name) =>
      finding({
        detail: `its ${DO_NOT_USE} names \`${name}\`, which is no skill under ${SKILLS_ROOT}`,
        kind: FINDING_KIND.sibling,
        path
      })
    )
}

const judgeLead = ({ description, path }) => {
  if (!LEADS_WITH_WORDS.test(description)) {
    return [
      finding({
        detail:
          "its description does not lead with the user's words: open it with USE WHEN: and a double-quoted phrase",
        kind: FINDING_KIND.lead,
        path
      })
    ]
  }
  return summaryOf({ description }) === ''
    ? [
        finding({
          detail:
            'its description has no sentence after the USE WHEN clause saying what the skill does',
          kind: FINDING_KIND.lead,
          path
        })
      ]
    : []
}

const judgeDescription = ({ description, folder, installed, path }) => {
  if (description === undefined || description === null) {
    return [
      finding({
        detail: 'has no description',
        kind: FINDING_KIND.description,
        path
      })
    ]
  }
  if (typeof description !== 'string') {
    return [
      finding({
        detail: 'its description is a mapping or a list, not a text',
        kind: FINDING_KIND.description,
        path
      })
    ]
  }
  const count = characters({ text: description })
  return [
    ...(count > DESCRIPTION_LIMIT
      ? [
          finding({
            detail:
              `its description is ${formatCount({ count })} characters, past the ` +
              `${DESCRIPTION_LIMIT} decision 29 allows`,
            kind: FINDING_KIND.length,
            path
          })
        ]
      : []),
    ...judgeLead({ description, path }),
    ...judgeSiblings({ description, folder, installed, path })
  ]
}

const judgeCase = ({ index, item, path, seen }) => {
  const label = `case ${index + 1}`
  if (item === null || typeof item !== 'object' || Array.isArray(item)) {
    return [
      finding({
        detail: `its ${label} is not an object`,
        kind: FINDING_KIND.evals,
        path
      })
    ]
  }
  const { assertions, id } = item
  return [
    ...(Number.isInteger(id)
      ? []
      : [
          finding({
            detail: `its ${label} has no integer id`,
            kind: FINDING_KIND.evals,
            path
          })
        ]),
    ...(Number.isInteger(id) && seen.includes(id)
      ? [
          finding({
            detail: `its ${label} repeats the id ${id}`,
            kind: FINDING_KIND.evals,
            path
          })
        ]
      : []),
    ...CASE_TEXTS.filter((key) => !isText({ value: item[key] })).map((key) =>
      finding({
        detail: `its ${label} (id ${id}) has no ${key}`,
        kind: FINDING_KIND.evals,
        path
      })
    ),
    ...(Array.isArray(assertions) && assertions.length > 0
      ? assertions.some((value) => !isText({ value }))
        ? [
            finding({
              detail: `its ${label} (id ${id}) has a blank assertion`,
              kind: FINDING_KIND.evals,
              path
            })
          ]
        : []
      : [
          finding({
            detail: `its ${label} (id ${id}) has no assertions`,
            kind: FINDING_KIND.evals,
            path
          })
        ])
  ]
}

// `{ findings, assertions }`, the assertions null when the file cannot be
// read as evals, so the template is judged only on evals that exist.
const judgeEvals = ({ evals, folder }) => {
  const path = `${SKILLS_ROOT}/${folder}/${EVALS_FILE}`
  const refused = ({ detail }) => ({
    assertions: null,
    findings: [finding({ detail, kind: FINDING_KIND.evals, path })]
  })
  if (evals === null) {
    return refused({
      detail: 'is missing: every skill has evals of at least three cases'
    })
  }
  let parsed
  try {
    parsed = JSON.parse(evals)
  } catch (error) {
    return refused({ detail: `does not parse: ${error.message}` })
  }
  if (!Array.isArray(parsed?.evals)) {
    return refused({ detail: 'has no `evals` list' })
  }
  const cases = parsed.evals
  const findings = [
    ...(parsed.skill_name === folder
      ? []
      : [
          finding({
            detail: `its skill_name is \`${String(parsed.skill_name)}\`, not its folder ${folder}`,
            kind: FINDING_KIND.evals,
            path
          })
        ]),
    ...(cases.length >= MINIMUM_CASES
      ? []
      : [
          finding({
            detail: `holds ${cases.length} case(s), fewer than the ${MINIMUM_CASES} required`,
            kind: FINDING_KIND.evals,
            path
          })
        ]),
    ...cases.flatMap((item, index) =>
      judgeCase({
        index,
        item,
        path,
        seen: cases.slice(0, index).map((earlier) => earlier?.id)
      })
    )
  ]
  return {
    assertions: cases.flatMap((item) =>
      Array.isArray(item?.assertions)
        ? item.assertions.filter((value) => typeof value === 'string')
        : []
    ),
    findings
  }
}

// Whether the SKILL.md has a level-two heading whose first word is Output,
// outside every code fence.
const hasOutputSection = ({ text }) =>
  text.split(LINE_BREAK).reduce(
    (state, line) => {
      if (FENCE.test(line)) return { ...state, fenced: !state.fenced }
      if (state.fenced) return state
      return OUTPUT_HEADING.test(line) ? { ...state, found: true } : state
    },
    { fenced: false, found: false }
  ).found

const judgeTemplate = ({ assertions, path, templates, text }) => {
  const output = hasOutputSection({ text })
  if (!output && templates.length === 0) {
    return [
      finding({
        detail: `has no template: neither a file under ${TEMPLATES_FOLDER}/ nor an Output section`,
        kind: FINDING_KIND.template,
        path
      })
    ]
  }
  if (assertions === null) return []
  const named =
    (output &&
      assertions.some((assertion) => assertion.includes(OUTPUT_WORDS))) ||
    templates.some((template) =>
      assertions.some((assertion) => assertion.includes(template))
    )
  return named
    ? []
    : [
        finding({
          detail:
            `no assertion of its evals names its template (${[
              ...(output ? [OUTPUT_WORDS] : []),
              ...templates
            ].join(', ')})`,
          kind: FINDING_KIND.template,
          path
        })
      ]
}

const judgeSkill = ({ installed, skill }) => {
  const { evals, folder, templates, text } = skill
  const path = `${SKILLS_ROOT}/${folder}/${SKILL_FILE}`
  if (text === null) {
    return [
      finding({
        detail: `is missing: the folder ${SKILLS_ROOT}/${folder} holds no ${SKILL_FILE}`,
        kind: FINDING_KIND.skill,
        path
      })
    ]
  }
  const { fields } = readSkillFields({ text })
  const judged = judgeEvals({ evals, folder })
  return [
    ...(fields === undefined
      ? []
      : judgeDescription({
          description: fields.description,
          folder,
          installed,
          path
        })),
    ...judged.findings,
    ...judgeTemplate({
      assertions: judged.assertions,
      path,
      templates,
      text
    })
  ]
}

export const gate = defineGate({
  claims:
    `every folder under ${SKILLS_ROOT} holds a ${SKILL_FILE} whose description ` +
    `is at most ${DESCRIPTION_LIMIT} characters once parsed, opens with USE ` +
    'WHEN: and a double-quoted phrase followed by a sentence saying what the ' +
    'skill does, and names after DO NOT USE: at least one other skill in ' +
    'backticks, every backticked skill name there being installed; an ' +
    `${EVALS_FILE} whose skill_name is the folder, with at least ` +
    `${MINIMUM_CASES} cases, each with a unique integer id, a prompt, an ` +
    'expected_output and assertions, none blank; and a template, a file ' +
    `under ${TEMPLATES_FOLDER}/ or an Output section, that an assertion ` +
    'names. Vendored skills are held alike.',
  id: 'verify-skill-completeness',
  notCovered:
    'whether the evals pass, which takes a model run; whether an assertion ' +
    "checks what it names, or the expected output is what the skill does; " +
    "whether the description's phrases are the words users type; a " +
    'frontmatter that does not parse, whose description is not judged here ' +
    '(verify-skill-frontmatter owns the parse and the name); a backticked ' +
    'single word after DO NOT USE: that is no skill name but has its shape; ' +
    'and the skill folders of other runtimes.',
  run: ({ skills }) => {
    const installed = new Set(
      skills.filter(({ text }) => text !== null).map(({ folder }) => folder)
    )
    return skills.flatMap((skill) => judgeSkill({ installed, skill }))
  }
})

const readIfPresent = ({ path }) =>
  existsSync(path) ? readFileSync(path, 'utf8') : null

// Every file under a skill's templates/, as `templates/<path>`.
const templatesOf = ({ directory }) => {
  const folder = join(directory, TEMPLATES_FOLDER)
  if (!existsSync(folder)) return []
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      [
        TEMPLATES_FOLDER,
        ...relative(folder, join(entry.parentPath, entry.name)).split(sep)
      ].join('/')
    )
    .sort()
}

// Every folder of .claude/skills/, with its SKILL.md, its evals and its
// template files, each null or empty when absent.
export const collectContext = ({ root }) => {
  const skillsRoot = join(root, SKILLS_ROOT)
  const folders = existsSync(skillsRoot)
    ? readdirSync(skillsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : []
  return {
    skills: folders.map((folder) => {
      const directory = join(skillsRoot, folder)
      return {
        evals: readIfPresent({ path: join(directory, EVALS_FILE) }),
        folder,
        templates: templatesOf({ directory }),
        text: readIfPresent({ path: join(directory, SKILL_FILE) })
      }
    })
  }
}

const readRoot = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  return index === NOT_FOUND
    ? resolve(HERE, '..')
    : resolve(process.argv[index + 1])
}

const main = () => {
  const context = collectContext({ root: readRoot() })
  const withEvals = context.skills.filter(({ evals }) => evals !== null).length
  reportGate({
    context,
    denominator:
      `${context.skills.length} skill(s) under ${SKILLS_ROOT}, ${withEvals} ` +
      'of them with evals',
    gate
  })
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'verify-skill-completeness.mjs')
) {
  main()
}
