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

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'
import {
  ALIAS_PREFIX,
  ANY_LAYER,
  APPS_DIR,
  APP_SRC_RE,
  ARCHITECTURE_CONTRACT_FILE,
  BARREL_FILE,
  CASING_PATTERN,
  HELPER_SUFFIX,
  HOOK_SUFFIX,
  IGNORED_DIRS,
  LAYER_FINDING,
  NAME_TOKEN,
  OWN_SCOPE,
  SRC_DIR,
  TESTS_FOLDER,
  TREE_RULE
} from './architecture.constant.mjs'
export {
  ANY_LAYER,
  APPS_DIR,
  ARCHITECTURE_CONTRACT_FILE,
  BARREL_FILE,
  CASING,
  LAYER_FINDING,
  OWN_SCOPE,
  SRC_DIR,
  TESTS_FOLDER,
  TREE_RULE
} from './architecture.constant.mjs'

const isText = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''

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
  isText({ value: shape?.entry })
    ? shape.entry.replace(NAME_TOKEN, name)
    : null

// ---------------------------------------------------------------------------
// The contract's shape
// ---------------------------------------------------------------------------

const ownScopes = new Set(Object.values(OWN_SCOPE))

// The shape of a layer's blocks and of every block nested in them.
const shapesOf = ({ shape }) => [
  shape,
  ...Object.values(shape.children ?? {})
    .filter(Boolean)
    .flatMap((child) => shapesOf({ shape: child }))
]

// A block names its one helper, or null for any number; a layer of hooks, each hook's.
const helperKeyFindings = ({ layer, where }) => {
  if (layer.block) {
    return shapesOf({ shape: layer.block }).every(
      ({ helper }) => helper === null || isText({ value: helper })
    )
      ? []
      : [`${where} has a block with no helper, nor null for any number`]
  }
  const holdsHooks = [HOOK_SUFFIX, HELPER_SUFFIX].every((suffix) =>
    layer.suffixes?.includes(suffix)
  )
  return holdsHooks && !isText({ value: layer.helper })
    ? [`${where} has hooks and names no helper`]
    : []
}

const layerShapeFindings = ({ index, layer }) => {
  const where = `layer ${index + 1}${isText({ value: layer?.id }) ? ` (${layer.id})` : ''}`
  if (layer === null || typeof layer !== 'object') {
    return [`${where} is not an object`]
  }
  return [
    ...['id', 'folder', 'holds', 'review'].flatMap((field) =>
      isText({ value: layer[field] }) ? [] : [`${where} has no ${field}`]
    ),
    ...(Array.isArray(layer.imports)
      ? []
      : [`${where} has no imports list`]),
    ...(ownScopes.has(layer.own)
      ? []
      : [`${where} has an own scope that is not any, block or none`]),
    ...(layer.own === OWN_SCOPE.BLOCK && !layer.block
      ? [`${where} reaches only its own block but holds no blocks`]
      : []),
    ...helperKeyFindings({ layer, where }),
    ...(layer.free || Array.isArray(layer.suffixes)
      ? []
      : [`${where} has no suffixes list`])
  ]
}

const duplicateFindings = ({ field, layers }) => {
  const seen = new Set()
  return layers.flatMap((layer) => {
    const value = layer?.[field]
    if (!isText({ value })) return []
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
    const cycle = firstFrom({ ids: edges.get(id), path: [...path, id] })
    if (cycle === null) done.add(id)
    return cycle
  }
  // The first cycle one of `ids` leads to; the ids after it are not visited.
  const firstFrom = ({ ids, path }) =>
    ids.reduce((found, id) => found ?? visit({ id, path }), null)
  return firstFrom({ ids: [...edges.keys()], path: [] })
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
  const ids = new Set(
    layers.map((layer) => layer?.id).filter((value) => isText({ value }))
  )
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
  const layer = byDepth({ contract }).find(({ folder }) =>
    segmentsOf({ path: folder }).every(
      (part, index) => segments[index] === part
    )
  )
  if (layer === undefined) return null
  const rest = segments.slice(segmentsOf({ path: layer.folder }).length)
  return { block: layer.block ? (rest[0] ?? null) : null, layer, rest }
}

export const layerById = ({ contract, id }) =>
  (contract?.layers ?? []).find((layer) => layer.id === id) ?? null

// ---------------------------------------------------------------------------
// The tree of an app's src/
// ---------------------------------------------------------------------------

const isUnderTests = ({ segments }) => segments.includes(TESTS_FOLDER)

// True when `srcPath` is a folder that only leads to a layer's folder, as
// components/ leads to components/ui/ when no layer owns components/.
const leadsToLayer = ({ contract, srcPath }) =>
  (contract?.layers ?? []).some((layer) =>
    layer.folder.startsWith(`${srcPath}/`)
  )

const childNamesOf = ({ shape }) =>
  [...Object.keys(shape.children ?? {}), TESTS_FOLDER]
    .map((name) => `${name}/`)
    .join(', ')

// A finding for the folder `rest` names below a block layer, or null.
const blockFolderFinding = ({ layer, rest, shape }) => {
  const [name, child, ...below] = rest
  if (!matchesCasing({ casing: shape.casing, name })) {
    return {
      detail: `no layer names this folder: a block of ${layer.id} must be named in ${shape.casing}`,
      rule: TREE_RULE.FOLDER
    }
  }
  if (child === undefined) return null
  const children = shape.children ?? {}
  if (!Object.hasOwn(children, child)) {
    return {
      detail: `a block of ${layer.id} holds only ${childNamesOf({ shape })}`,
      rule: TREE_RULE.CHILD
    }
  }
  if (below.length === 0) return null
  const nested = children[child]
  if (nested === null) {
    return {
      detail: `${child}/ of a block of ${layer.id} holds files only`,
      rule: TREE_RULE.CHILD
    }
  }
  return blockFolderFinding({ layer, rest: below, shape: nested })
}

const folderFinding = ({ contract, srcPath }) => {
  const segments = segmentsOf({ path: srcPath })
  if (isUnderTests({ segments })) return null
  const placed = layerOf({ contract, srcPath })
  if (!placed) {
    return leadsToLayer({ contract, srcPath })
      ? null
      : {
          detail: 'no layer of the contract names this folder',
          rule: TREE_RULE.FOLDER
        }
  }
  const { layer, rest } = placed
  if (layer.free || rest.length === 0) return null
  if (!layer.block) {
    return {
      detail: `the ${layer.id} layer is flat and holds files only`,
      rule: TREE_RULE.CHILD
    }
  }
  return blockFolderFinding({ layer, rest, shape: layer.block })
}

const suffixOf = ({ name }) => {
  const dot = name.indexOf('.')
  return dot === -1 ? '' : name.slice(dot)
}

const fileFinding = ({ contract, srcPath }) => {
  const segments = segmentsOf({ path: srcPath })
  if (isUnderTests({ segments })) return null
  if (segments.length === 1) {
    const allowed = (contract?.rootFiles ?? []).map(({ name }) => name)
    return allowed.includes(srcPath)
      ? null
      : {
          detail: `a file at the root of src/ is one of: ${allowed.join(', ') || 'none'}`,
          rule: TREE_RULE.FILE
        }
  }
  const placed = layerOf({ contract, srcPath })
  if (!placed || placed.layer.free) return null
  const { layer } = placed
  const name = segments.at(-1)
  if (name === BARREL_FILE && layer.block) return null
  const suffix = suffixOf({ name })
  if ((layer.suffixes ?? []).includes(suffix)) return null
  return {
    detail: `the ${layer.id} layer allows ${(layer.suffixes ?? []).join(', ')}${layer.block ? ` and the ${BARREL_FILE} barrel` : ''}, not ${suffix || 'a file without a suffix'}`,
    rule: TREE_RULE.SUFFIX
  }
}

// Every folder and file of an app's src/ the contract refuses. `entries` are
// `{ kind, path }`, `kind` 'dir' or 'file' and `path` relative to src/ with
// forward slashes; nothing below a refused folder is judged again.
export const treeFindings = ({ contract, entries }) => {
  const refused = []
  return [...entries]
    .sort((left, right) => left.path.localeCompare(right.path))
    .flatMap(({ kind, path }) => {
      if (refused.some((folder) => path.startsWith(`${folder}/`)))
        return []
      const finding =
        kind === 'dir'
          ? folderFinding({ contract, srcPath: path })
          : fileFinding({ contract, srcPath: path })
      if (!finding) return []
      if (kind === 'dir') refused.push(path)
      return [{ ...finding, path }]
    })
}

// ---------------------------------------------------------------------------
// The blocks of an app's src/
// ---------------------------------------------------------------------------

// Every block of the tree: `{ files, layer, name, path, shape }`, the blocks a
// block's child holds included (a screen's components). `entries` are as
// treeFindings takes them. A folder that is another layer's folder, or a
// tests folder, is no block.
export const blocksOf = ({ contract, entries }) => {
  const folders = entries.filter(({ kind }) => kind === 'dir')
  const filesIn = ({ path }) =>
    entries
      .filter(
        ({ kind, path: entry }) =>
          kind === 'file' && entry.startsWith(`${path}/`)
      )
      .map(({ path: entry }) => entry.slice(path.length + 1))
      .filter((entry) => !entry.includes('/'))
  const layerFolders = new Set(
    (contract?.layers ?? []).map(({ folder }) => folder)
  )
  const childFolders = ({ path }) =>
    folders
      .map(({ path: entry }) => entry)
      .filter(
        (entry) =>
          entry.startsWith(`${path}/`) &&
          !entry.slice(path.length + 1).includes('/') &&
          !layerFolders.has(entry) &&
          entry.slice(path.length + 1) !== TESTS_FOLDER
      )
  const collect = ({ layer, parent, shape }) =>
    childFolders({ path: parent }).flatMap((path) => {
      const name = path.slice(parent.length + 1)
      const nested = Object.entries(shape.children ?? {})
        .filter(([, childShape]) => childShape)
        .flatMap(([child, childShape]) =>
          collect({ layer, parent: `${path}/${child}`, shape: childShape })
        )
      return [
        { files: filesIn({ path }), layer, name, path, shape },
        ...nested
      ]
    })
  return (contract?.layers ?? [])
    .filter((layer) => layer.block && !layer.free)
    .flatMap((layer) =>
      collect({ layer, parent: layer.folder, shape: layer.block })
    )
}

// ---------------------------------------------------------------------------
// Reading the apps of a repository
// ---------------------------------------------------------------------------

const isDir = ({ path }) => {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

// Every folder and file under `dir`, as `{ kind, path }` relative to `base`.
export const walkTree = ({ base, dir = base }) =>
  readdirSync(dir)
    .filter((name) => !IGNORED_DIRS.has(name))
    .flatMap((name) => {
      const full = join(dir, name)
      const path = full
        .slice(base.length + 1)
        .split(sep)
        .join('/')
      return isDir({ path: full })
        ? [{ kind: 'dir', path }, ...walkTree({ base, dir: full })]
        : [{ kind: 'file', path }]
    })

// Every app under apps/ that has a src/, with the entries of that src/.
export const readApps = ({ root }) =>
  readdirSync(join(root, APPS_DIR))
    .filter((name) => isDir({ path: join(root, APPS_DIR, name, SRC_DIR) }))
    .map((name) => ({
      app: `${APPS_DIR}/${name}`,
      entries: walkTree({ base: join(root, APPS_DIR, name, SRC_DIR) })
    }))

// ---------------------------------------------------------------------------
// The import matrix (local/layer-imports)
// ---------------------------------------------------------------------------

export const appSrcOf = ({ path }) => {
  const groups = APP_SRC_RE.exec(path)?.groups
  return groups ? { app: groups.app, srcPath: groups.srcPath } : null
}

// A file of a unit's tests is not judged: a test mocks what its unit
// reaches, transitively included (ADR 0007).
export const isJudgedSource = ({ srcPath }) =>
  !segmentsOf({ path: srcPath }).includes(TESTS_FOLDER)

// The layer a src/ path imports as: a layer, or a root file of rootFiles.
const importerOf = ({ contract, srcPath }) => {
  const placed = layerOf({ contract, srcPath })
  if (placed) return placed
  const root = (contract?.rootFiles ?? []).find(
    ({ name }) => name === srcPath
  )
  return root
    ? {
        block: null,
        layer: {
          id: root.name,
          imports: root.imports,
          own: OWN_SCOPE.ANY
        },
        rest: []
      }
    : null
}

// `{ kind, from, to }` when the file at `srcPath` may not import
// `specifier`, else null. Only `@/` specifiers are judged: a package is
// local/dependency-seam's, and a relative import is refused by the alias rule.
export const importFinding = ({ contract, specifier, srcPath }) => {
  if (!specifier.startsWith(ALIAS_PREFIX)) return null
  const importer = importerOf({ contract, srcPath })
  if (!importer) return null
  const { layer: from } = importer
  const target = layerOf({
    contract,
    srcPath: specifier.slice(ALIAS_PREFIX.length)
  })
  const allowed = from.imports ?? []
  if (!target) {
    return allowed.includes(ANY_LAYER)
      ? null
      : { from: from.id, kind: LAYER_FINDING.UNKNOWN, to: null }
  }
  const { layer: to } = target
  if (to.id !== from.id) {
    return allowed.includes(ANY_LAYER) || allowed.includes(to.id)
      ? null
      : { from: from.id, kind: LAYER_FINDING.LAYER, to: to.id }
  }
  if (from.own === OWN_SCOPE.ANY) return null
  if (from.own === OWN_SCOPE.BLOCK && target.block === importer.block) {
    return null
  }
  return { from: from.id, kind: LAYER_FINDING.OWN, to: to.id }
}
