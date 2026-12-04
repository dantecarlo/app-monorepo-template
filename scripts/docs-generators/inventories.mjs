// @ts-check
// ---------------------------------------------------------------------------
// inventories — the generators of the listings the docs held by hand
// (DOCDRIFT-06): the skills, the agents and the steps of the gate.
//
// Each lists its source in Markdown tables, one per owner of the entries: the
// core's `skills/core` and a capability's `skills/<capability>`, likewise
// `agents/<owner>` in docs/maps/global-map.md and `gates/<owner>` in
// docs/harness.md, each between the markers the document holds inside the
// owner's region, so a prune drops a capability's entries with its region and
// what is left equals what the generator then writes. The text beside a name
// is the first sentence of the source's own description, so a listing cannot
// say more or less than its source does.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { matchesAny } from '../manifest.mjs'

import { firstSentence, readFrontmatter, renderTable } from './render.mjs'

export const MAP_DOCUMENT = 'docs/maps/global-map.md'
export const HARNESS_DOCUMENT = 'docs/harness.md'
const SKILLS_FOLDER = '.claude/skills'
const SKILL_FILE = 'SKILL.md'
const AGENTS_FOLDER = '.agents/agents'
const AGENT_SUFFIX = '.agent.md'
const GATES_FILE = '.agents/contracts/gates.json'
const MANIFEST_FILE = 'template.manifest.json'
const CORE_OWNER = 'core'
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
 * The capabilities of the manifest under the root, each with its claims; none
 * when the tree holds no manifest, which makes every entry the core's.
 * @param {{ root: string }} input
 * @returns {{ claims: string[], id: string }[]}
 */
const capabilitiesOf = ({ root }) => {
  const path = join(root, MANIFEST_FILE)
  if (!existsSync(path)) return []
  return JSON.parse(readFileSync(path, 'utf8')).capabilities ?? []
}

/**
 * The owner of a file: the capability whose claims match it, else the core.
 * @param {{ capabilities: { claims: string[], id: string }[], file: string }} input
 */
const ownerOf = ({ capabilities, file }) =>
  capabilities.find(({ claims }) =>
    matchesAny({ path: file, patterns: claims })
  )?.id ?? CORE_OWNER

/**
 * One table per owner that has a row, keyed `<id>/<owner>`: the core first,
 * then the capabilities in the order of the manifest.
 * @param {{
 *   capabilities: { id: string }[],
 *   header: string[],
 *   id: string,
 *   rows: { owner: string, row: string[] }[]
 * }} input
 * @returns {Map<string, string>}
 */
const blocksOf = ({ capabilities, header, id, rows }) => {
  /** @type {Map<string, string>} */
  const blocks = new Map()
  for (const owner of [CORE_OWNER, ...capabilities.map((item) => item.id)]) {
    const owned = rows.filter((entry) => entry.owner === owner)
    if (owned.length > 0) {
      blocks.set(
        `${id}/${owner}`,
        renderTable({ header, rows: owned.map((entry) => entry.row) })
      )
    }
  }
  return blocks
}

/**
 * @param {{ folder: string, id: string, kind: string, root: string }} input
 */
const describedList = ({ folder, id, kind, root }) => {
  /** @type {string[]} */
  const findings = []
  const capabilities = capabilitiesOf({ root })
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
    return {
      owner: ownerOf({ capabilities, file }),
      row: [
        `\`${name}\``,
        `\`${file}\``,
        summaryOf({ description: front.description ?? '' })
      ]
    }
  })
  return {
    blocks: blocksOf({
      capabilities,
      header: [kind, 'Source', 'What it is'],
      id,
      rows
    }),
    findings
  }
}

export const skillsGenerator = Object.freeze({
  documents: [MAP_DOCUMENT],
  generate: (/** @type {{ root: string }} */ { root }) =>
    describedList({ folder: SKILLS_FOLDER, id: 'skills', kind: 'Skill', root }),
  id: 'skills'
})

export const agentsGenerator = Object.freeze({
  documents: [MAP_DOCUMENT],
  generate: (/** @type {{ root: string }} */ { root }) =>
    describedList({ folder: AGENTS_FOLDER, id: 'agents', kind: 'Agent', root }),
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
    const rows = steps.map((/** @type {Record<string, string>} */ step) => ({
      owner: step.capability ?? CORE_OWNER,
      row: [`\`${step.id}\``, step.stage, step.profile, step.cost]
    }))
    return {
      blocks: blocksOf({
        capabilities: capabilitiesOf({ root }),
        header: ['Step', 'Stage', 'Profile', 'Cost'],
        id: 'gates',
        rows
      }),
      findings: []
    }
  },
  id: 'gates'
})
