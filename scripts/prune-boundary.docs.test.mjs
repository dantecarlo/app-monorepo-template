// ---------------------------------------------------------------------------
// The docs a prune leaves (DOCDRIFT-09), checked on this repository. Each
// capability the manifest declares is pruned in turn, together with
// template-maintainer, which /init always prunes (docs/manifest.md): the docs,
// skills and living specs that remain are read without the regions of those
// two owners, and every path they cite must still exist, while every block of
// the inventory generators must equal what its generator writes over what
// remains.
//
// Not read: the generated tables of the screen-templates catalog, which keep
// the column of a pruned app until `pnpm docs:generate` runs
// (docs/manifest.md).
//
// Run: node --test scripts/prune-boundary.docs.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  docPathFindings,
  inPathScope,
  treeOfPaths
} from './doc-paths.detect.mjs'
import { runGenerators } from './docs-generate.mjs'
import {
  agentsGenerator,
  gateStepsGenerator,
  HARNESS_DOCUMENT,
  MAP_DOCUMENT,
  skillsGenerator
} from './docs-generators/inventories.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import { pruneRegistry } from './gate/registry.mjs'
import { dropRegions } from './manifest.mjs'
import {
  listRepositoryFiles,
  ownersOf,
  prunedFilesOf,
  readRepositoryFile,
  REPOSITORY_MANIFEST
} from './prune-boundary.repository.mjs'

const ALWAYS_PRUNED = 'template-maintainer'
const GATES_FILE = '.agents/contracts/gates.json'
const MANIFEST_FILE = 'template.manifest.json'
const SKILL_OR_AGENT =
  /^(?:\.claude\/skills\/[^/]+\/SKILL\.md|\.agents\/agents\/[^/]+\.agent\.md)$/u
const INVENTORY_DOCUMENTS = [MAP_DOCUMENT, HARNESS_DOCUMENT]
const INVENTORIES = [skillsGenerator, agentsGenerator, gateStepsGenerator]

const DECLARED = REPOSITORY_MANIFEST.capabilities.map(({ id }) => id)
const ALL_FILES = listRepositoryFiles()

// The owners one prune removes: the capability and, when the manifest
// declares it, template-maintainer.
const ownersPruned = ({ capabilityId }) =>
  DECLARED.includes(ALWAYS_PRUNED) && capabilityId !== ALWAYS_PRUNED
    ? [capabilityId, ALWAYS_PRUNED]
    : [capabilityId]

const readWithoutRegions = ({ owners, path }) =>
  owners.reduce(
    (text, owner) => dropRegions({ owner, text }),
    readRepositoryFile({ path })
  )

// What the prune of `owners` leaves: the paths kept, the text of each read
// without the regions of those owners.
const afterPrune = ({ owners }) => {
  const pruned = new Set(
    owners.flatMap((capabilityId) => prunedFilesOf({ capabilityId }))
  )
  const kept = ALL_FILES.filter((path) => !pruned.has(path))
  const read = (path) => readWithoutRegions({ owners, path })
  return { kept, read }
}

const citationFindings = ({ owners }) => {
  const { kept, read } = afterPrune({ owners })
  const tree = treeOfPaths({ paths: kept, read })
  const docs = kept
    .filter((path) => inPathScope({ path }))
    .map((path) => ({ path, text: read(path) }))
  return docPathFindings({ docs, tree }).map(({ detail }) => detail)
}

// The inventory generators run over a scratch tree of what remains: its
// skills, agents, gate registry and manifest, and the two documents that hold
// their blocks, each read without the regions of the pruned owners.
const inventoryProblems = ({ owners }) => {
  const { kept, read } = afterPrune({ owners })
  const registry = owners.reduce(
    (current, capability) => pruneRegistry({ capability, registry: current }),
    JSON.parse(readRepositoryFile({ path: GATES_FILE }))
  )
  const manifest = {
    ...REPOSITORY_MANIFEST,
    capabilities: REPOSITORY_MANIFEST.capabilities.filter(
      ({ id }) => !owners.includes(id)
    )
  }
  const files = {
    [GATES_FILE]: `${JSON.stringify(registry, null, 2)}\n`,
    [MANIFEST_FILE]: `${JSON.stringify(manifest, null, 2)}\n`,
    ...Object.fromEntries(
      kept
        .filter((path) => SKILL_OR_AGENT.test(path))
        .map((path) => [path, read(path)])
    ),
    ...Object.fromEntries(
      INVENTORY_DOCUMENTS.filter((path) => kept.includes(path)).map((path) => [
        path,
        read(path)
      ])
    )
  }
  return withScratchTree({
    files,
    prefix: 'prune-boundary-docs-',
    use: ({ root }) =>
      runGenerators({ check: true, generators: INVENTORIES, root })
  })
}

test('after the prune of each capability, the docs that remain cite only paths that remain', () => {
  const capabilities = DECLARED.filter((id) => id !== ALWAYS_PRUNED)
  assert.ok(capabilities.length > 0, 'the manifest declares no capability')

  const problems = capabilities.flatMap((capabilityId) => {
    const owners = ownersPruned({ capabilityId })
    return [
      ...citationFindings({ owners }),
      ...inventoryProblems({ owners })
    ].map((detail) => `${capabilityId}: ${detail}`)
  })
  assert.deepEqual(problems, [])
})

test("a citation outside its capability's region is named after the prune", () => {
  const text = [
    'outside: `lib/gone.mjs`',
    '<!-- region cap -->',
    'inside: `lib/also-gone.mjs`',
    '<!-- endregion cap -->',
    'kept: `lib/stays.mjs`',
    ''
  ].join('\n')
  const tree = treeOfPaths({
    paths: ['lib/stays.mjs'],
    read: () => ''
  })
  const findings = docPathFindings({
    docs: [{ path: 'docs/x.md', text: dropRegions({ owner: 'cap', text }) }],
    tree
  })

  assert.equal(findings.length, 1)
  assert.match(findings[0].detail, /lib\/gone\.mjs.*does not exist/u)
})

test('the prune of a capability drops its regions and no other', () => {
  const text = [
    'core line',
    '<!-- region first -->',
    'first line',
    '<!-- endregion first -->',
    '<!-- region second -->',
    'second line',
    '<!-- endregion second -->',
    ''
  ].join('\n')

  assert.equal(
    dropRegions({ owner: 'first', text }),
    [
      'core line',
      '<!-- region second -->',
      'second line',
      '<!-- endregion second -->',
      ''
    ].join('\n')
  )
})

test('this suite is claimed by the core, so no prune deletes it', () => {
  assert.deepEqual(ownersOf({ file: import.meta.filename }), ['core'])
})
