#!/usr/bin/env node
// ---------------------------------------------------------------------------
// prune-plan — what a selection removes, read only (MANIFEST-05).
//
// `pnpm prune:plan <preset | capability…>` takes a preset id, or the
// capabilities to keep, and prints what the prune of every other capability
// the manifest declares takes: each file it deletes, each region it drops
// with its file, lines and condition (MANIFEST-02), each entry of the
// dependency registry it owns and each step of the gate registry it owns.
// It is the plan step of the executor of docs/INIT_AND_HARNESS_PLAN.md
// Stage 6.2, and changes no file.
//
// Exit 0 with the plan; exit 1 naming an argument that is neither a preset
// nor a declared capability.
// ---------------------------------------------------------------------------

import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { REGISTRY_FILE as GATES_FILE } from './gate/registry.mjs'
import { parseRegions, REGISTRY_FILE } from './manifest.mjs'
import {
  listRepositoryFiles,
  prunedFilesOf,
  readRepositoryFile,
  REPOSITORY_MANIFEST
} from './prune-boundary.repository.mjs'

const REGION_WORD = 'region '
const LINE_BREAK = '\n'
const INDENT = '  '
const FAILURE_STATUS = 1

// The capabilities a selection keeps and prunes. One argument that names a
// preset is that preset; any other list names the capabilities to keep.
export const selectionOf = ({ args, manifest }) => {
  const declared = manifest.capabilities.map(({ id }) => id)
  if (args.length === 0) {
    throw new Error(
      `name a preset (${manifest.presets.map(({ id }) => id).join(', ')}) or the capabilities to keep`
    )
  }
  const preset =
    args.length === 1
      ? manifest.presets.find(({ id }) => id === args[0])
      : undefined
  const chosen = preset ? preset.capabilities : [...new Set(args)]
  const unknown = chosen.find((id) => !declared.includes(id))
  if (unknown !== undefined) {
    throw new Error(
      `"${unknown}" is neither a preset nor a capability template.manifest.json declares`
    )
  }
  return {
    chosen,
    unchosen: declared.filter((id) => !chosen.includes(id))
  }
}

// The regions of one file whose condition names a capability pruned.
const regionsDropped = ({ path, unchosen }) => {
  const text = readRepositoryFile({ path })
  if (!text.includes(REGION_WORD)) return []
  return parseRegions({ text })
    .regions.filter(({ owners }) =>
      owners.some((owner) => unchosen.includes(owner))
    )
    .map(({ end, owner, start }) => `${path}:${start}-${end} ${owner}`)
}

// What the prune of `unchosen` takes from this repository, in four lists.
export const planOf = ({ unchosen }) => {
  const deleted = new Map()
  for (const capabilityId of unchosen) {
    for (const path of prunedFilesOf({ capabilityId })) {
      if (!deleted.has(path)) deleted.set(path, capabilityId)
    }
  }
  const regions = listRepositoryFiles()
    .filter((path) => !deleted.has(path))
    .flatMap((path) => regionsDropped({ path, unchosen }))
  const entries = JSON.parse(
    readRepositoryFile({ path: REGISTRY_FILE })
  ).packages.filter(({ owner }) => unchosen.includes(owner))
  const steps = JSON.parse(
    readRepositoryFile({ path: GATES_FILE })
  ).steps.filter(({ capability }) => unchosen.includes(capability))
  return {
    entries: entries.map(({ name, owner }) => `${name} (${owner})`),
    files: [...deleted.keys()].sort(),
    regions,
    steps: steps.map(({ capability, id }) => `${id} (${capability})`)
  }
}

const section = ({ items, title }) => [
  `${title} (${items.length}):`,
  ...items.map((item) => `${INDENT}${item}`)
]

export const renderPlan = ({ chosen, plan, unchosen }) =>
  [
    `prune:plan keeps ${chosen.join(', ') || 'nothing'}; it prunes ${unchosen.join(', ') || 'nothing'}`,
    ...section({ items: plan.files, title: 'files it deletes' }),
    ...section({ items: plan.regions, title: 'regions it drops' }),
    ...section({
      items: plan.entries,
      title: 'registry entries it removes'
    }),
    ...section({ items: plan.steps, title: 'gate steps it removes' }),
    'prune:plan changes no file.'
  ].join(LINE_BREAK)

const isMain = () =>
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain()) {
  try {
    const selection = selectionOf({
      args: process.argv.slice(2),
      manifest: REPOSITORY_MANIFEST
    })
    const plan = planOf({ unchosen: selection.unchosen })
    console.log(renderPlan({ ...selection, plan }))
  } catch (error) {
    console.error(`prune:plan: ${error.message}`)
    process.exit(FAILURE_STATUS)
  }
}
