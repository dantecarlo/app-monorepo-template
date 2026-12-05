// ---------------------------------------------------------------------------
// The skills a prune leaves (SKILL-09), checked on this repository for every
// selection /init offers, as scripts/prune-boundary.selections.mjs spells
// them. Every skill that remains, its SKILL.md and evals read for the
// selection with the rule of the manifest engine (MANIFEST-04), passes the
// run of verify:skill-completeness: in particular, no remaining skill names
// after DO NOT USE: a skill the prune removed.
//
// Run: node --test scripts/prune-boundary.skills.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'

import { ownersOf, REPO_ROOT } from './prune-boundary.repository.mjs'
import {
  afterPrune,
  SELECTIONS,
  unchosenWith
} from './prune-boundary.selections.mjs'
import {
  collectContext,
  FINDING_KIND,
  gate
} from './verify-skill-completeness.mjs'

const SKILLS_ROOT = '.claude/skills'
const SKILL_FILE = 'SKILL.md'
const EVALS_FILE = 'evals/evals.json'
const TEMPLATES_FOLDER = 'templates/'
const SKILL_PATH = /^\.claude\/skills\/([^/]+)\/(.+)$/u

// The completeness context of the skills one selection leaves, the shape
// collectContext gathers from a tree: each folder under .claude/skills/ with
// a kept file, its SKILL.md and evals read for the selection or null when
// pruned, and its kept files under templates/.
const skillContextOf = ({ kept, read }) => {
  const parts = kept
    .map((path) => SKILL_PATH.exec(path))
    .filter((match) => match !== null)
    .map(([path, folder, rest]) => ({ folder, path, rest }))
  const present = new Set(parts.map(({ path }) => path))
  const readPart = ({ folder, rest }) => {
    const path = `${SKILLS_ROOT}/${folder}/${rest}`
    return present.has(path) ? read(path) : null
  }
  const folders = [...new Set(parts.map(({ folder }) => folder))].sort()
  return {
    skills: folders.map((folder) => ({
      evals: readPart({ folder, rest: EVALS_FILE }),
      folder,
      templates: parts
        .filter(
          (part) =>
            part.folder === folder &&
            part.rest.startsWith(TEMPLATES_FOLDER)
        )
        .map(({ rest }) => rest)
        .sort(),
      text: readPart({ folder, rest: SKILL_FILE })
    }))
  }
}

// A core skill folder, its files replaced by a synthetic pair whose DO NOT
// USE names a skill the diagrams capability owns: the manifest claims each
// core skill folder by name, so the synthetic skill takes a real one's place.
const SYNTHETIC_FOLDER = 'arch'
const SYNTHETIC_SKILL = `${SKILLS_ROOT}/${SYNTHETIC_FOLDER}/${SKILL_FILE}`
const SYNTHETIC_EVALS = `${SKILLS_ROOT}/${SYNTHETIC_FOLDER}/${EVALS_FILE}`
const PRUNED_SIBLING = 'archify'
const SYNTHETIC_TEXT = [
  '---',
  `name: ${SYNTHETIC_FOLDER}`,
  'description: >-',
  '  USE WHEN: "map the parts". Lists the parts of a change. DO NOT USE:',
  `  drawing them (use \`${PRUNED_SIBLING}\`).`,
  '---',
  '',
  '# Synthetic',
  '',
  '## Output',
  '',
  'Parts: <one line each>',
  ''
].join('\n')
const SYNTHETIC_CASE = ({ id }) => ({
  assertions: ['Replies in the shape of the Output section: Parts'],
  expected_output: 'The parts, one line each.',
  id,
  prompt: 'Map the parts of this change.'
})
const SYNTHETIC_EVALS_TEXT = JSON.stringify({
  evals: [1, 2, 3].map((id) => SYNTHETIC_CASE({ id })),
  skill_name: SYNTHETIC_FOLDER
})

// The findings on the synthetic core skill once `unchosen` is pruned, its
// files read in place of the folder's own.
const syntheticFindingsAfter = ({ unchosen }) => {
  const { kept, read } = afterPrune({ unchosen })
  const synthetic = new Map([
    [SYNTHETIC_SKILL, SYNTHETIC_TEXT],
    [SYNTHETIC_EVALS, SYNTHETIC_EVALS_TEXT]
  ])
  return gate
    .run(
      skillContextOf({
        kept: [...new Set([...kept, ...synthetic.keys()])],
        read: (path) => synthetic.get(path) ?? read(path)
      })
    )
    .filter(({ path }) => path.includes(`/${SYNTHETIC_FOLDER}/`))
}

test('a core skill that names a pruned sibling is caught', () => {
  assert.deepEqual(ownersOf({ file: join(REPO_ROOT, SYNTHETIC_SKILL) }), [
    'core'
  ])
  assert.deepEqual(
    syntheticFindingsAfter({ unchosen: unchosenWith({ ids: [] }) }),
    []
  )

  const findings = syntheticFindingsAfter({
    unchosen: unchosenWith({ ids: ['diagrams'] })
  })

  assert.deepEqual(
    findings.map(({ kind }) => kind),
    [FINDING_KIND.sibling]
  )
  assert.match(
    findings[0].detail,
    new RegExp(`\`${PRUNED_SIBLING}\``, 'u')
  )
})

test('every skill a prune leaves is complete', () => {
  assert.ok(SELECTIONS.length > 0, 'the manifest declares no capability')

  const problems = SELECTIONS.flatMap(({ name, unchosen }) =>
    gate
      .run(skillContextOf(afterPrune({ unchosen })))
      .map(({ detail }) => `${name}: ${detail}`)
  )
  assert.deepEqual(problems, [])
})

test('the skills read from the files are those the gate collects', () => {
  const shape = ({ skills }) =>
    skills.map(({ evals, folder, templates, text }) => ({
      evals: evals !== null,
      folder,
      templates,
      text: text !== null
    }))
  const { kept, read } = afterPrune({ unchosen: [] })

  assert.deepEqual(
    shape(skillContextOf({ kept, read })),
    shape(collectContext({ root: REPO_ROOT }))
  )
})

test('this suite is claimed by the core, so no prune deletes it', () => {
  assert.deepEqual(ownersOf({ file: import.meta.filename }), ['core'])
})
