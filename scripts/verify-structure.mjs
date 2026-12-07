#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-structure — the block contract of every app's src/
// (harness/architecture ARCH-03).
//
// It reads from the layer contract, .agents/contracts/architecture.json, which
// layers hold blocks, the entry each block names, whether it carries a barrel
// and the casing of its folder, and keeps no list of its own (decision 32):
//
//   - a block folder is named in its layer's casing;
//   - a block carries its index.ts barrel when its layer asks for one;
//   - a block carries its entry: <Name>.screen.tsx for a screen,
//     <Name>.component.tsx for a template, a ui block, a container and a
//     screen's own component, <Name>.provider.tsx for a provider.
//
// What a block may hold besides is verify:architecture's: its child folders
// and the suffixes of its files.
//
// Usage:
//   node scripts/verify-structure.mjs
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  BARREL_FILE,
  blocksOf,
  contractFindings,
  entryOf,
  matchesCasing,
  readApps,
  readArchitecture,
  SRC_DIR
} from '../eslint-local-rules/architecture.detect.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const BLOCK_RULE = Object.freeze({
  BARREL: 'block-barrel-missing',
  CASING: 'block-casing',
  ENTRY: 'block-entry-missing'
})

// Every way one block breaks its layer's shape.
const blockFindings = ({ files, layer, name, shape }) => {
  const entry = entryOf({ name, shape })
  return [
    ...(matchesCasing({ casing: shape.casing, name })
      ? []
      : [
          {
            detail: `a block of ${layer.id} must be named in ${shape.casing}`,
            rule: BLOCK_RULE.CASING
          }
        ]),
    ...(shape.barrel && !files.includes(BARREL_FILE)
      ? [{ detail: `no ${BARREL_FILE} barrel`, rule: BLOCK_RULE.BARREL }]
      : []),
    ...(entry && !files.includes(entry)
      ? [
          {
            detail: `a block of ${layer.id} is missing its entry "${entry}"`,
            rule: BLOCK_RULE.ENTRY
          }
        ]
      : [])
  ]
}

export const gate = defineGate({
  claims:
    'every block of every layer the layer contract gives blocks is named in ' +
    'its casing and carries its entry and, where its layer asks, its ' +
    'index.ts barrel; the block layers, entries and casings are read from ' +
    '.agents/contracts/architecture.json.',
  id: 'verify-structure',
  notCovered:
    'the child folders and the file suffixes of a block, which ' +
    'verify:architecture checks; what the entry renders; and the optional ' +
    'members of a block (.style.ts, .constant.ts, hooks/, models/), allowed ' +
    'but not required.',
  run: ({ apps = [], contract }) => {
    const malformed = contractFindings({ contract })
    if (malformed.length > 0) return malformed
    return apps.flatMap(({ app, entries }) =>
      blocksOf({ contract, entries }).flatMap((block) =>
        blockFindings(block).map(
          ({ detail, rule }) =>
            `[${rule}] ${app}/${SRC_DIR}/${block.path} — ${detail}`
        )
      )
    )
  }
})

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const contract = readArchitecture({ root: REPO_ROOT })
  const apps = readApps({ root: REPO_ROOT })
  const blocks = apps.reduce(
    (sum, { entries }) => sum + blocksOf({ contract, entries }).length,
    0
  )
  reportGate({
    context: { apps, contract },
    denominator: `${blocks} block(s) of ${apps.length} app(s)`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
