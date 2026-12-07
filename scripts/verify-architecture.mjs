#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-architecture — holds the tree and the architecture docs to the layer
// contract, .agents/contracts/architecture.json (decision 32 of
// docs/INIT_AND_HARNESS_PLAN.md; harness/architecture ARCH-01).
//
// It refuses a contract that names a layer twice, imports a layer it does not
// name, or whose layers import each other in a cycle (ARCH-01); and, in every
// app under apps/, a folder under src/ no layer names, a child folder its
// block does not allow, and a file whose suffix its layer does not allow
// (ARCH-02); and a layer tree or import matrix block of an architecture doc
// that differs from what the layers generator writes from the contract
// (ARCH-07).
//
// Usage:
//   node scripts/verify-architecture.mjs
// ---------------------------------------------------------------------------

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  contractFindings,
  readApps,
  readArchitecture,
  SRC_DIR,
  treeFindings
} from '../eslint-local-rules/architecture.detect.mjs'
import { applyBlocks } from './docs-generate.mjs'
import {
  LAYERS_DOCUMENTS,
  LAYERS_ID,
  layerBlocks
} from './docs-generators/layers.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REGENERATE_HINT = 'run `pnpm docs:generate` and commit the result'

// The architecture docs of the layers generator under `root`, with their
// text; a doc a pruned capability removed is left out.
export const readLayerDocuments = ({ root }) =>
  LAYERS_DOCUMENTS.filter((document) =>
    existsSync(join(root, document))
  ).map((document) => ({
    document,
    markdown: readFileSync(join(root, document), 'utf8')
  }))

// The layer blocks of each doc that differ from the contract, and the
// markers of a layer block the generator no longer writes.
const documentFindings = ({ contract, documents }) => {
  const blocks = layerBlocks({ contract })
  return documents.flatMap(({ document, markdown }) => {
    const { orphaned, stale } = applyBlocks({
      blocks,
      markdown,
      prefix: LAYERS_ID
    })
    return [
      ...stale.map(
        (id) =>
          `[stale-layer-block] ${document}: the block ${id} differs from the layer contract: ${REGENERATE_HINT}`
      ),
      ...orphaned.map(
        (id) =>
          `[stale-layer-block] ${document}: the markers of ${id} hold a block the layers generator does not write`
      )
    ]
  })
}

export const gate = defineGate({
  claims:
    'the layer contract names every layer once, imports only layers it ' +
    'names, and has no cycle between its layers; every folder under the ' +
    'src/ of every app is a layer, a block or a child its block allows, and ' +
    'every file carries a suffix its layer allows; and the layer tree and ' +
    'import matrix blocks of the architecture docs equal what the layers ' +
    'generator writes from the contract.',
  id: 'verify-architecture',
  notCovered:
    'whether a layer holds what its line says it holds, which review and ' +
    'the G-architecture group of validate-all read; the trees of app/ and ' +
    'test/ and every __tests__/ folder, named by their frameworks; and the ' +
    'entry, barrel and casing of a block, which verify:structure checks.',
  run: ({ apps = [], contract, documents = [] }) => {
    const malformed = contractFindings({ contract })
    if (malformed.length > 0) return malformed
    return [
      ...apps.flatMap(({ app, entries }) =>
        treeFindings({ contract, entries }).map(
          ({ detail, path, rule }) =>
            `[${rule}] ${app}/${SRC_DIR}/${path} — ${detail}`
        )
      ),
      ...documentFindings({ contract, documents })
    ]
  }
})

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const contract = readArchitecture({ root: REPO_ROOT })
  const apps = readApps({ root: REPO_ROOT })
  const documents = readLayerDocuments({ root: REPO_ROOT })
  const entries = apps.reduce(
    (sum, { entries: list }) => sum + list.length,
    0
  )
  reportGate({
    context: { apps, contract, documents },
    denominator:
      `${contract?.layers?.length ?? 0} layer(s) of the contract, and ` +
      `${entries} folder(s) and file(s) under the src/ of ${apps.length} app(s), ` +
      `and ${documents.length} architecture doc(s)`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
