// @ts-check
// ---------------------------------------------------------------------------
// inventories — the generators of the listings the docs held by hand
// (DOCDRIFT-06): the skills, the agents and the steps of the gate.
//
// Each lists its source in one Markdown table, between the markers of the
// document that holds the listing: `skills/list` and `agents/list` in
// docs/maps/global-map.md, `gates/steps` in docs/harness.md. The text beside a
// name is the first sentence of the source's own description, so a listing
// cannot say more or less than its source does.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { firstSentence, readFrontmatter, renderTable } from './render.mjs'

export const MAP_DOCUMENT = 'docs/maps/global-map.md'
export const HARNESS_DOCUMENT = 'docs/harness.md'
const SKILLS_FOLDER = '.claude/skills'
const SKILL_FILE = 'SKILL.md'
const AGENTS_FOLDER = '.agents/agents'
const AGENT_SUFFIX = '.agent.md'
const GATES_FILE = '.agents/contracts/gates.json'
const USE_WHEN = 'USE WHEN:'
const DO_NOT_USE = 'DO NOT USE:'

/**
 * What a skill or an agent says it is: the first sentence of its description
 * outside its `USE WHEN:` and `DO NOT USE:` clauses; for a description that
 * opens with `USE WHEN:`, the first sentence after that clause.
 * @param {{ description: string }} input
 */
export const summaryOf = ({ description }) => {
  const withoutAvoid = description.split(DO_NOT_USE)[0]
  const [before, ...rest] = withoutAvoid.split(USE_WHEN)
  if (before.trim() !== '' || rest.length === 0) {
    return firstSentence({ text: before })
  }
  const clause = rest.join(USE_WHEN)
  const end = clause.search(/\.\s/u)
  return end === -1 ? '' : firstSentence({ text: clause.slice(end + 1) })
}

/**
 * @param {{ folder: string, root: string }} input
 * @returns {{ file: string, name: string }[]}
 */
const entriesOf = ({ folder, root }) => {
  const absolute = join(root, folder)
  if (!existsSync(absolute)) return []
  return readdirSync(absolute, { withFileTypes: true })
    .map((entry) => ({ entry, name: entry.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .flatMap(({ entry, name }) => {
      if (folder === SKILLS_FOLDER) {
        const file = `${folder}/${name}/${SKILL_FILE}`
        return entry.isDirectory() && existsSync(join(root, file))
          ? [{ file, name }]
          : []
      }
      return entry.isFile() && name.endsWith(AGENT_SUFFIX)
        ? [
            {
              file: `${folder}/${name}`,
              name: name.slice(0, -AGENT_SUFFIX.length)
            }
          ]
        : []
    })
}

/**
 * @param {{ folder: string, kind: string, root: string }} input
 */
const describedList = ({ folder, kind, root }) => {
  /** @type {string[]} */
  const findings = []
  const rows = entriesOf({ folder, root }).map(({ file, name }) => {
    const front = readFrontmatter({
      text: readFileSync(join(root, file), 'utf8')
    })
    if (front.name !== name) {
      findings.push(
        `${file}: its frontmatter name is "${front.name ?? ''}", not "${name}"`
      )
    }
    if (front.description === undefined || front.description === '') {
      findings.push(`${file}: it has no description`)
    }
    return [
      `\`${name}\``,
      `\`${file}\``,
      summaryOf({ description: front.description ?? '' })
    ]
  })
  return {
    findings,
    text: renderTable({ header: [kind, 'Source', 'What it is'], rows })
  }
}

export const skillsGenerator = Object.freeze({
  documents: [MAP_DOCUMENT],
  generate: (/** @type {{ root: string }} */ { root }) => {
    const { findings, text } = describedList({
      folder: SKILLS_FOLDER,
      kind: 'Skill',
      root
    })
    return { blocks: new Map([['skills/list', text]]), findings }
  },
  id: 'skills'
})

export const agentsGenerator = Object.freeze({
  documents: [MAP_DOCUMENT],
  generate: (/** @type {{ root: string }} */ { root }) => {
    const { findings, text } = describedList({
      folder: AGENTS_FOLDER,
      kind: 'Agent',
      root
    })
    return { blocks: new Map([['agents/list', text]]), findings }
  },
  id: 'agents'
})

export const gateStepsGenerator = Object.freeze({
  documents: [HARNESS_DOCUMENT],
  generate: (/** @type {{ root: string }} */ { root }) => {
    const path = join(root, GATES_FILE)
    if (!existsSync(path)) {
      return {
        blocks: new Map(),
        findings: [`${GATES_FILE} does not exist`]
      }
    }
    const { steps } = JSON.parse(readFileSync(path, 'utf8'))
    const rows = steps.map(
      (/** @type {Record<string, string>} */ step) => [
        `\`${step.id}\``,
        step.stage,
        step.profile,
        step.cost
      ]
    )
    return {
      blocks: new Map([
        [
          'gates/steps',
          renderTable({
            header: ['Step', 'Stage', 'Profile', 'Cost'],
            rows
          })
        ]
      ]),
      findings: []
    }
  },
  id: 'gates'
})
