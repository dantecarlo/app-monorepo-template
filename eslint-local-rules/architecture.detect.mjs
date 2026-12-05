// ---------------------------------------------------------------------------
// The layer contract of every app's src/ (decision 32; ADR 0007): its one
// reader, shared by local/layer-imports, verify:architecture,
// verify:structure and the layers docs generator, so no reader keeps a layer
// list of its own.
//
// `contractFindings` judges the contract's shape: every layer named once,
// every import target a layer, and no cycle between layers. `layerOf` places
// a path under an app's src/ in its layer and block, the layer whose folder
// is the longest prefix of the path winning (components/ui before
// components).
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const ARCHITECTURE_CONTRACT_FILE =
  '.agents/contracts/architecture.json'

// Every layer the import list `*` stands for.
export const ANY_LAYER = '*'

export const OWN_SCOPE = Object.freeze({
  ANY: 'any',
  BLOCK: 'block',
  NONE: 'none'
})

export const CASING = Object.freeze({
  KEBAB: 'kebab-case',
  PASCAL: 'PascalCase'
})

const CASING_PATTERN = Object.freeze({
  [CASING.KEBAB]: /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u,
  [CASING.PASCAL]: /^[A-Z][A-Za-z0-9]*$/u
})

// The barrel every block may hold.
export const BARREL_FILE = 'index.ts'

// The folder every unit may keep its tests in.
export const TESTS_FOLDER = '__tests__'

const NAME_TOKEN = '{Name}'

const isText = (value) => typeof value === 'string' && value.trim() !== ''

// The contract at `root`, or null when it cannot be read: every reader then
// fails closed, and verify:architecture names the unreadable file.
export const readArchitecture = ({ root }) => {
  try {
    return JSON.parse(
      readFileSync(join(root, ARCHITECTURE_CONTRACT_FILE), 'utf8')
    )
  } catch {
    return null
  }
}

export const matchesCasing = ({ casing, name }) =>
  CASING_PATTERN[casing]?.test(name) ?? false

// The entry file a block of `shape` named `name` must hold, or null.
export const entryOf = ({ name, shape }) =>
  isText(shape?.entry) ? shape.entry.replace(NAME_TOKEN, name) : null

// ---------------------------------------------------------------------------
// The contract's shape
// ---------------------------------------------------------------------------

const OWN_SCOPES = new Set(Object.values(OWN_SCOPE))

const layerShapeFindings = ({ index, layer }) => {
  const where = `layer ${index + 1}${isText(layer?.id) ? ` (${layer.id})` : ''}`
  if (layer === null || typeof layer !== 'object') {
    return [`${where} is not an object`]
  }
  return [
    ...['id', 'folder', 'holds', 'review'].flatMap((field) =>
      isText(layer[field]) ? [] : [`${where} has no ${field}`]
    ),
    ...(Array.isArray(layer.imports)
      ? []
      : [`${where} has no imports list`]),
    ...(OWN_SCOPES.has(layer.own)
      ? []
      : [`${where} has an own scope that is not any, block or none`]),
    ...(layer.own === OWN_SCOPE.BLOCK && !layer.block
      ? [`${where} reaches only its own block but holds no blocks`]
      : []),
    ...(layer.free || Array.isArray(layer.suffixes)
      ? []
      : [`${where} has no suffixes list`])
  ]
}

const duplicateFindings = ({ field, layers }) => {
  const seen = new Set()
  return layers.flatMap((layer) => {
    const value = layer?.[field]
    if (!isText(value)) return []
    if (seen.has(value)) return [`the ${field} ${value} is named twice`]
    seen.add(value)
    return []
  })
}

const unknownTargetFindings = ({ ids, layers }) =>
  layers.flatMap((layer) =>
    (Array.isArray(layer?.imports) ? layer.imports : [])
      .filter((target) => target !== ANY_LAYER && !ids.has(target))
      .map(
        (target) =>
          `the layer ${layer.id} imports ${target}, which is not a layer`
      )
  )

// The first cycle of the import graph, self-imports aside, as its path.
const cycleOf = ({ layers }) => {
  const edges = new Map(
    layers.map((layer) => [
      layer.id,
      (Array.isArray(layer.imports) ? layer.imports : []).filter(
        (target) => target !== ANY_LAYER && target !== layer.id
      )
    ])
  )
  const done = new Set()
  const visit = ({ id, path }) => {
    if (path.includes(id)) return [...path.slice(path.indexOf(id)), id]
    if (done.has(id) || !edges.has(id)) return null
    const next = [...path, id]
    for (const target of edges.get(id)) {
      const cycle = visit({ id: target, path: next })
      if (cycle) return cycle
    }
    done.add(id)
    return null
  }
  for (const id of edges.keys()) {
    const cycle = visit({ id, path: [] })
    if (cycle) return cycle
  }
  return null
}

// Every way the contract is malformed, as one line each; none when it holds.
export const contractFindings = ({ contract }) => {
  if (contract === null || typeof contract !== 'object') {
    return [`${ARCHITECTURE_CONTRACT_FILE} cannot be read as an object`]
  }
  if (!Array.isArray(contract.layers) || contract.layers.length === 0) {
    return [`${ARCHITECTURE_CONTRACT_FILE} names no layers`]
  }
  const { layers } = contract
  const shape = layers.flatMap((layer, index) =>
    layerShapeFindings({ index, layer })
  )
  const ids = new Set(layers.map((layer) => layer?.id).filter(isText))
  const cycle = shape.length === 0 ? cycleOf({ layers }) : null
  return [
    ...shape,
    ...duplicateFindings({ field: 'id', layers }),
    ...duplicateFindings({ field: 'folder', layers }),
    ...unknownTargetFindings({ ids, layers }),
    ...(cycle
      ? [`the layers import each other in a cycle: ${cycle.join(' -> ')}`]
      : [])
  ]
}

// ---------------------------------------------------------------------------
// Where a path sits
// ---------------------------------------------------------------------------

const segmentsOf = ({ path }) => path.split('/').filter(Boolean)

// The layers sorted so the deepest folder is matched first.
const byDepth = ({ contract }) =>
  [...(contract?.layers ?? [])].sort(
    (left, right) =>
      segmentsOf({ path: right.folder }).length -
      segmentsOf({ path: left.folder }).length
  )

// `{ layer, block, rest }` for a path relative to an app's src/, or null when
// no layer's folder holds it. `block` is the block folder's name when the
// layer holds blocks, and `rest` the segments below the layer's folder.
export const layerOf = ({ contract, srcPath }) => {
  const segments = segmentsOf({ path: srcPath })
  for (const layer of byDepth({ contract })) {
    const folder = segmentsOf({ path: layer.folder })
    const inside = folder.every((part, index) => segments[index] === part)
    if (!inside) continue
    const rest = segments.slice(folder.length)
    return { block: layer.block ? (rest[0] ?? null) : null, layer, rest }
  }
  return null
}

export const layerById = ({ contract, id }) =>
  (contract?.layers ?? []).find((layer) => layer.id === id) ?? null
