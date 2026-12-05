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
// (ARCH-02).
//
// Usage:
//   node scripts/verify-architecture.mjs
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  contractFindings,
  readApps,
  readArchitecture,
  SRC_DIR,
  treeFindings
} from '../eslint-local-rules/architecture.detect.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const gate = defineGate({
  claims:
    'the layer contract names every layer once, imports only layers it ' +
    'names, and has no cycle between its layers; every folder under the ' +
    'src/ of every app is a layer, a block or a child its block allows, and ' +
    'every file carries a suffix its layer allows.',
  id: 'verify-architecture',
  notCovered:
    'whether a layer holds what its line says it holds, which review and ' +
    'the G-architecture group of validate-all read; the trees of app/ and ' +
    'test/ and every __tests__/ folder, named by their frameworks; and the ' +
    'entry, barrel and casing of a block, which verify:structure checks.',
  run: ({ apps = [], contract }) => {
    const malformed = contractFindings({ contract })
    if (malformed.length > 0) return malformed
    return apps.flatMap(({ app, entries }) =>
      treeFindings({ contract, entries }).map(
        ({ detail, path, rule }) =>
          `[${rule}] ${app}/${SRC_DIR}/${path} — ${detail}`
      )
    )
  }
})

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const contract = readArchitecture({ root: REPO_ROOT })
  const apps = readApps({ root: REPO_ROOT })
  const entries = apps.reduce(
    (sum, { entries: list }) => sum + list.length,
    0
  )
  reportGate({
    context: { apps, contract },
    denominator:
      `${contract?.layers?.length ?? 0} layer(s) of the contract, and ` +
      `${entries} folder(s) and file(s) under the src/ of ${apps.length} app(s)`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
