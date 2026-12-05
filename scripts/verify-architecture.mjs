#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-architecture — holds the tree and the architecture docs to the layer
// contract, .agents/contracts/architecture.json (decision 32 of
// docs/INIT_AND_HARNESS_PLAN.md; harness/architecture ARCH-01).
//
// It refuses a contract that names a layer twice, imports a layer it does not
// name, or whose layers import each other in a cycle.
//
// Usage:
//   node scripts/verify-architecture.mjs
// ---------------------------------------------------------------------------

import { argv } from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  contractFindings,
  readArchitecture
} from '../eslint-local-rules/architecture.detect.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const gate = defineGate({
  claims:
    'the layer contract names every layer once, imports only layers it ' +
    'names, and has no cycle between its layers.',
  id: 'verify-architecture',
  notCovered:
    'whether a layer holds what its line says it holds, which review and ' +
    'the G-architecture group of validate-all read.',
  run: ({ contract }) => contractFindings({ contract })
})

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const contract = readArchitecture({ root: REPO_ROOT })
  reportGate({
    context: { contract },
    denominator: `${contract?.layers?.length ?? 0} layer(s) of the contract`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
