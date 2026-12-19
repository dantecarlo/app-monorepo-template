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
//     screen's own component, <Name>.provider.tsx for a provider;
//   - a block holds at most one helper, the one its layer names after it
//     (ARCH-11), and a hook in a hooks folder is a block of one file, whose
//     one helper carries its name.
//
// What a block may hold besides is verify:architecture's: its child folders
// and the suffixes of its files.
//
// Usage:
//   node scripts/verify-structure.mjs
// ---------------------------------------------------------------------------

import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'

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
import {
  CAMEL_NAME_TOKEN,
  HELPER_SUFFIX,
  HOOK_NAME_TOKEN,
  HOOK_SUFFIX,
  NAME_TOKEN
} from '../eslint-local-rules/architecture.constant.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'
import { BLOCK_RULE, REPO_ROOT } from './verify-structure.constant.mjs'
export { BLOCK_RULE } from './verify-structure.constant.mjs'

const helpersAmong = ({ files }) =>
  files.filter((file) => file.endsWith(HELPER_SUFFIX))

// A block whose helpers are not the one its layer names after it.
const helperFindings = ({ files, layer, name, shape }) => {
  const helpers = helpersAmong({ files })
  if (shape.helper === null || helpers.length === 0) return []
  const own = shape.helper
    .replace(NAME_TOKEN, name)
    .replace(
      CAMEL_NAME_TOKEN,
      `${name.charAt(0).toLowerCase()}${name.slice(1)}`
    )
  return helpers.every((file) => file === own)
    ? []
    : [
        {
          detail: `a block of ${layer.id} holds one helper at most, "${own}", not ${helpers.join(' and ')}`,
          rule: BLOCK_RULE.HELPER
        }
      ]
}

// Every helper of a hooks folder that no hook beside it is named after: the
// hooks layer's own folder, and the folder of that name in a block.
const hookHelperFindings = ({ contract, entries }) => {
  const layer = contract.layers.find(({ helper }) => Boolean(helper))
  if (layer === undefined) return []
  const folders = [
    layer.folder,
    ...blocksOf({ contract, entries })
      .filter(({ shape }) =>
        Object.hasOwn(shape.children ?? {}, layer.folder)
      )
      .map(({ path }) => `${path}/${layer.folder}`)
  ]
  return folders.flatMap((folder) => {
    const files = entries
      .filter(
        ({ kind, path }) =>
          kind === 'file' && path.startsWith(`${folder}/`)
      )
      .map(({ path }) => path.slice(folder.length + 1))
      .filter((file) => !file.includes('/'))
    const named = new Set(
      files
        .filter((file) => file.endsWith(HOOK_SUFFIX))
        .map((file) =>
          layer.helper.replace(
            HOOK_NAME_TOKEN,
            file.slice(0, -HOOK_SUFFIX.length)
          )
        )
    )
    return helpersAmong({ files })
      .filter((file) => !named.has(file))
      .map((file) => ({
        detail: `no hook beside it is named after it: the one helper of use<Name>${HOOK_SUFFIX} is use<Name>${HELPER_SUFFIX}`,
        path: `${folder}/${file}`,
        rule: BLOCK_RULE.HELPER
      }))
  })
}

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
      : []),
    ...helperFindings({ files, layer, name, shape })
  ]
}

export const gate = defineGate({
  claims:
    'every block of every layer the layer contract gives blocks is named in ' +
    'its casing, carries its entry and, where its layer asks, its ' +
    'index.ts barrel, and holds at most the one helper its layer names ' +
    'after it; a helper of a hooks folder is named after a hook beside ' +
    'it; the block layers, entries, casings and helpers are read from ' +
    '.agents/contracts/architecture.json.',
  id: 'verify-structure',
  notCovered:
    'the child folders and the file suffixes of a block, which ' +
    'verify:architecture checks; what the entry renders; the modules of a ' +
    'lib folder, which holds as many as its library needs; and the optional ' +
    'members of a block (.style.ts, .constant.ts, hooks/, models/), allowed ' +
    'but not required.',
  run: ({ apps = [], contract }) => {
    const malformed = contractFindings({ contract })
    if (malformed.length > 0) return malformed
    return apps.flatMap(({ app, entries }) =>
      [
        ...blocksOf({ contract, entries }).flatMap((block) =>
          blockFindings(block).map((finding) => ({
            ...finding,
            path: block.path
          }))
        ),
        ...hookHelperFindings({ contract, entries })
      ].map(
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
