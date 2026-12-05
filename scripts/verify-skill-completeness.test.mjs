#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Companion for verify-skill-completeness (SKILL-01, SKILL-03 to SKILL-08,
// SKILL-11). Once every skill meets decision 29 the gate has no finding in
// the repository, so its cases are the only evidence it can go red at all.
//
// The cases hand the gate's `run` synthetic skills, each differing from a
// healthy pair by one thing: `lint-copy`, and `copy-write`, the sibling its
// DO NOT USE names. The checks then run the gate as a process over a scratch
// tree in the OS temp directory, which `withScratchTree` removes, and over
// the repository itself.
//
// Usage:
//   node --test scripts/verify-skill-completeness.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { registerCases, runCases } from './gate/cases.mjs'
import { blindGate } from './gate/gate.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import { gate } from './verify-skill-completeness.mjs'

const GATE = join(
  dirname(fileURLToPath(import.meta.url)),
  'verify-skill-completeness.mjs'
)
const FAILED = 1
const PASSED = 0
const LIMIT = 500
const FOLDER = 'lint-copy'
const SIBLING = 'copy-write'
const MISSING = 'copy-polish'
const LOCK = '.claude/skills-lock.json'
const OUTPUT_ASSERTION = 'Replies in the shape of the Output section'
const OUTPUT = ['## Output', '', '```text', 'Verdict: <pass | fail>', '```']

const describe = ({ self, sibling }) => [
  'description: >-',
  `  USE WHEN: "${self}", "check ${self}". Judges ${self} against the catalog`,
  `  and reports each finding. DO NOT USE: other work (use \`${sibling}\`).`
]

const skillText = ({ body = OUTPUT, head, name }) =>
  ['---', `name: ${name}`, ...head, '---', '', `# ${name}`, '', ...body].join(
    '\n'
  )

const caseOf = ({ assertions = [OUTPUT_ASSERTION], id }) => ({
  assertions,
  expected_output: `The skill runs and replies, case ${id}.`,
  id,
  prompt: `Run the skill, case ${id}.`
})

const evalsText = ({
  cases = [1, 2, 3].map((id) => caseOf({ id })),
  name
}) => `${JSON.stringify({ evals: cases, skill_name: name }, null, 2)}\n`

// A skill that meets the bar; each part can be replaced.
const healthy = ({
  body,
  evals,
  folder = FOLDER,
  head,
  sibling = SIBLING,
  templates = []
}) => ({
  evals: evals === undefined ? evalsText({ name: folder }) : evals,
  folder,
  templates,
  text: skillText({
    body,
    head: head ?? describe({ self: folder, sibling }),
    name: folder
  })
})

const pair =
  (overrides = {}) =>
  () => ({
    skills: [
      healthy({ folder: SIBLING, sibling: FOLDER }),
      healthy(overrides)
    ]
  })

// A description of exactly `length` characters once parsed, in a `>-` block.
const sized = ({ length }) => {
  const opening = 'USE WHEN: "lint the copy". Lints the copy'
  const closing = `. DO NOT USE: other work (use \`${SIBLING}\`).`
  const filler = 'y'.repeat(length - opening.length - closing.length - 1)
  return ['description: >-', `  ${opening} ${filler}${closing}`]
}

export const CASES = [
  {
    context: pair(),
    expected: 0,
    name: 'a healthy skill passes'
  },
  {
    context: () => ({
      skills: pair()().skills.map((skill) => ({
        ...skill,
        text: skill.text.replaceAll('\n', '\r\n')
      }))
    }),
    expected: 0,
    name: 'a skill checked out with CRLF line endings passes'
  },
  {
    context: () => ({
      skills: [
        ...pair()().skills,
        {
          evals: evalsText({ name: 'stray' }),
          folder: 'stray',
          templates: [],
          text: null
        }
      ]
    }),
    expected: 1,
    name: 'a skill folder with no SKILL.md is refused'
  },
  {
    context: pair({ head: sized({ length: LIMIT }) }),
    expected: 0,
    name: 'a description of exactly 500 characters passes'
  },
  {
    context: pair({ head: sized({ length: LIMIT + 1 }) }),
    expected: 1,
    name: 'a description of 501 characters is refused'
  },
  {
    context: pair({
      head: [
        'description: >',
        `  ${sized({ length: LIMIT })[1].trim()}`
      ]
    }),
    expected: 1,
    name: 'the line break a folded description keeps is counted'
  },
  {
    context: pair({ head: ['license: MIT'] }),
    expected: 1,
    name: 'a skill with no description is refused'
  },
  {
    context: pair({ head: ['description:', '  short: Lints.'] }),
    expected: 1,
    name: 'a description that is a mapping is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        '  Generates a component. USE WHEN: "new component". DO NOT USE: other',
        `  work (use \`${SIBLING}\`).`
      ]
    }),
    expected: 1,
    name: 'a description that does not open with USE WHEN and a quoted phrase is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        '  USE WHEN: lint the copy. Lints the copy. DO NOT USE: other work (use',
        `  \`${SIBLING}\`).`
      ]
    }),
    expected: 1,
    name: 'a USE WHEN whose first phrase is not quoted is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        `  USE WHEN: "lint the copy". DO NOT USE: new copy (use \`${SIBLING}\`).`
      ]
    }),
    expected: 1,
    name: 'a description with no sentence after its USE WHEN clause is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        '  USE WHEN: "lint the copy". Lints the copy of a screen.'
      ]
    }),
    expected: 1,
    name: 'a description with no DO NOT USE is refused'
  },
  {
    context: pair({ sibling: FOLDER }),
    expected: 1,
    name: 'a DO NOT USE that names no installed sibling is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        '  USE WHEN: "lint the copy". Lints the copy of a screen. DO NOT USE:',
        '  writing new copy.'
      ]
    }),
    expected: 1,
    name: 'a DO NOT USE with no backticked name is refused'
  },
  {
    context: pair({ sibling: MISSING }),
    expected: 1,
    name: 'a DO NOT USE that names a skill that is not installed is refused'
  },
  {
    context: pair({
      head: [
        'description: >-',
        '  USE WHEN: "lint the copy". Lints the copy of a screen. DO NOT USE: new',
        `  copy (use \`${SIBLING}\`), a release (run \`pnpm run release\`).`
      ]
    }),
    expected: 0,
    name: 'a backticked command after DO NOT USE is not read as a skill'
  },
  {
    context: pair({ evals: null }),
    expected: 1,
    name: 'a skill with no evals/evals.json is refused'
  },
  {
    context: pair({ evals: '{ "skill_name": "lint-copy", "evals": [], }' }),
    expected: 1,
    name: 'evals that do not parse are refused'
  },
  {
    context: pair({ evals: evalsText({ name: 'lint' }) }),
    expected: 1,
    name: 'evals whose skill_name is not the folder are refused'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [1, 2].map((id) => caseOf({ id })),
        name: FOLDER
      })
    }),
    expected: 1,
    name: 'evals with fewer than three cases are refused'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [
          caseOf({ id: 1 }),
          { ...caseOf({ id: 2 }), assertions: [], expected_output: ' ' },
          caseOf({ id: 3 })
        ],
        name: FOLDER
      })
    }),
    expected: 2,
    name: 'a case missing its prompt, expected output or assertions is refused'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [
          caseOf({ id: 1 }),
          { ...caseOf({ id: 2 }), assertions: ['Names the copy', ''] },
          caseOf({ id: 3 })
        ],
        name: FOLDER
      })
    }),
    expected: 1,
    name: 'a blank assertion is refused'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [caseOf({ id: 1 }), caseOf({ id: 2 }), caseOf({ id: 1 })],
        name: FOLDER
      })
    }),
    expected: 1,
    name: 'two cases with one id are refused'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [caseOf({ id: 1 }), caseOf({ id: 2 }), caseOf({ id: '3' })],
        name: FOLDER
      })
    }),
    expected: 1,
    name: 'a case whose id is not an integer is refused'
  },
  {
    context: pair({ body: ['The procedure.'] }),
    expected: 1,
    name: 'a skill with neither a templates/ file nor an Output section is refused'
  },
  {
    context: pair({
      body: ['```markdown', ...OUTPUT, '```']
    }),
    expected: 1,
    name: 'an Output heading inside a code fence is no template'
  },
  {
    context: pair({
      body: ['## Output Format', '', 'Verdict: <pass | fail>']
    }),
    expected: 0,
    name: 'an Output heading with more words passes'
  },
  {
    context: pair({
      evals: evalsText({
        cases: [1, 2, 3].map((id) =>
          caseOf({ assertions: ['Names the copy'], id })
        ),
        name: FOLDER
      })
    }),
    expected: 1,
    name: 'evals that never name the template are refused'
  },
  {
    context: pair({
      body: ['The procedure.'],
      evals: evalsText({
        cases: [1, 2, 3].map((id) =>
          caseOf({
            assertions: ['Writes the report from templates/report.md'],
            id
          })
        ),
        name: FOLDER
      }),
      templates: ['templates/report.md']
    }),
    expected: 0,
    name: 'a template under templates/ that an assertion names passes'
  },
  {
    context: pair({
      head: [...describe({ self: FOLDER, sibling: SIBLING }), 'bad line']
    }),
    expected: 0,
    name: 'a frontmatter that does not parse is left to the frontmatter gate'
  }
]

const files = ({ skills }) =>
  Object.fromEntries(
    skills.flatMap(({ evals, folder, templates, text }) => [
      ...(text === null ? [] : [[`.claude/skills/${folder}/SKILL.md`, text]]),
      ...(evals === null
        ? []
        : [[`.claude/skills/${folder}/evals/evals.json`, evals]]),
      ...templates.map((template) => [
        `.claude/skills/${folder}/${template}`,
        'A template.\n'
      ])
    ])
  )

const runGate = ({ tree }) =>
  withScratchTree({
    files: tree,
    prefix: 'skill-completeness-run-',
    use: ({ root }) =>
      spawnSync(process.execPath, [GATE, '--root', root], {
        encoding: 'utf8'
      })
  })

const checks = [
  {
    name: 'a finding names the file and the length it found',
    run: () => {
      const [finding] = gate.run(pair({ head: sized({ length: LIMIT + 1 }) })())
      assert.match(
        finding.detail,
        /^\.claude\/skills\/lint-copy\/SKILL\.md: its description is 501 characters, past the 500/u
      )
    }
  },
  {
    name: 'a finding names the sibling that is not installed',
    run: () => {
      const [finding] = gate.run(pair({ sibling: MISSING })())
      assert.match(finding.detail, /`copy-polish`/u)
    }
  },
  {
    name: 'the cases fail against a gate that finds nothing',
    run: () => {
      const failures = runCases({
        cases: CASES,
        gate: blindGate({ gate })
      })
      assert.ok(failures.length > 0, 'every case passed a blinded gate')
    }
  },
  {
    name: 'a vendored skill is held to the same bar',
    run: () => {
      const { skills } = pair({
        evals: null,
        head: sized({ length: LIMIT + 200 })
      })()
      const result = runGate({
        tree: {
          ...files({ skills }),
          [LOCK]: JSON.stringify({
            skills: { [FOLDER]: { license: 'MIT' } },
            version: 1
          })
        }
      })
      assert.equal(result.status, FAILED, result.stdout)
      assert.match(result.stderr, /verify-skill-completeness: 2 problem/u)
    }
  },
  {
    name: 'the gate run over a tree with an incomplete skill exits 1 and names it',
    run: () => {
      const result = runGate({
        tree: files({ skills: pair({ evals: null })().skills })
      })
      assert.equal(result.status, FAILED, result.stdout)
      assert.match(result.stderr, /verify-skill-completeness: 1 problem/u)
      assert.match(result.stderr, /lint-copy\/evals\/evals\.json/u)
    }
  },
  {
    name: 'the gate run over a healthy tree exits 0',
    run: () => {
      const result = runGate({ tree: files({ skills: pair()().skills }) })
      assert.equal(result.status, PASSED, result.stderr)
      assert.match(result.stdout, /2 skill\(s\) under \.claude\/skills/u)
    }
  },
  {
    name: 'the gate exits 0 over the repository and states what it judged',
    run: () => {
      const result = spawnSync(process.execPath, [GATE], {
        encoding: 'utf8'
      })
      assert.equal(result.status, PASSED, result.stderr)
      assert.match(result.stdout, /verify-skill-completeness: PASS/u)
      assert.match(result.stdout, /\d+ skill\(s\) under \.claude\/skills/u)
      assert.match(result.stdout, /NOT covered: /u)
    }
  }
]

registerCases({ cases: CASES, checks, gate, meta: import.meta })
