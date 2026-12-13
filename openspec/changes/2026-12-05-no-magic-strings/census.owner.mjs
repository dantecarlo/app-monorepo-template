// ---------------------------------------------------------------------------
// The owner a literal's constant moves to, for the two census scripts of this
// change, resolved from the layer contract (.agents/contracts/architecture.json)
// through its one reader, eslint-local-rules/architecture.detect.mjs. No layer
// or folder name is written here: a repository with another contract gets its
// own owners.
//
// - A file of a block layer: its block's folder, or, for a block's child that
//   holds blocks (a screen's components/), that child block's folder.
// - A file of a layer whose suffixes allow a constant file: its own folder.
// - A file of a layer that allows none (a store): the folder of the layer that
//   holds constants only, among those its layer may import.
// - A root file of an app's src/, or a free layer's file: its own folder.
// - A package's file: its own folder.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const WORKSPACE_FILE = 'pnpm-workspace.yaml'
const CONSTANT_SUFFIX = '.constant.ts'
const CONSTANTS_ONLY = new Set([CONSTANT_SUFFIX, '.type.ts'])

const findRoot = ({ from }) =>
  existsSync(join(from, WORKSPACE_FILE))
    ? from
    : dirname(from) === from
      ? null
      : findRoot({ from: dirname(from) })

export const ROOT = findRoot({ from: dirname(fileURLToPath(import.meta.url)) })

const { layerById, layerOf, matchesCasing, readArchitecture } = await import(
  pathToFileURL(join(ROOT, 'eslint-local-rules', 'architecture.detect.mjs')).href
)

export { layerById, matchesCasing }

export const CONTRACT = readArchitecture({ root: ROOT })

const folderOf = ({ parts }) => parts.slice(0, -1).join('/')

const constantsLayerFor = ({ contract, layer }) =>
  contract.layers.find(
    (candidate) =>
      (layer.imports ?? []).includes(candidate.id) &&
      !candidate.block &&
      (candidate.suffixes ?? []).length > 0 &&
      candidate.suffixes.every((suffix) => CONSTANTS_ONLY.has(suffix))
  ) ?? null

const blockOwner = ({ base, layer, rest }) => {
  const [block, child, childBlock] = rest
  const childShape = layer.block.children?.[child]
  if (childShape && childBlock && rest.length > 3) return `${base}/${block}/${child}/${childBlock}`
  return `${base}/${block}`
}

export const ownerOf = ({ contract = CONTRACT, file }) => {
  const parts = file.split('/')
  if (parts[0] !== 'apps') return folderOf({ parts })
  const scope = parts.slice(0, 3).join('/')
  const placed = layerOf({ contract, srcPath: parts.slice(3).join('/') })
  if (!placed || placed.layer.free) return folderOf({ parts })
  const { layer, rest } = placed
  const base = `${scope}/${layer.folder}`
  if (layer.block && rest.length > 1) return blockOwner({ base, layer, rest })
  if ((layer.suffixes ?? []).includes(CONSTANT_SUFFIX)) return folderOf({ parts })
  const constants = constantsLayerFor({ contract, layer })
  return constants ? `${scope}/${constants.folder}` : folderOf({ parts })
}

const subdirs = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((entry) => statSync(join(dir, entry)).isDirectory()) : []

// Every block of every block layer, across the apps: `<Block>` and, for a
// child that holds blocks, `<Block>.<child>.<ChildBlock>`.
export const blocksByLayer = ({ contract = CONTRACT, root = ROOT }) => {
  const apps = subdirs(join(root, 'apps')).map((app) => join(root, 'apps', app, 'src'))
  const blocks = new Map()
  contract.layers
    .filter((layer) => layer.block)
    .forEach((layer) => {
      const names = new Set()
      apps.forEach((src) => {
        const base = join(src, ...layer.folder.split('/'))
        subdirs(base)
          .filter((name) => layerOf({ contract, srcPath: `${layer.folder}/${name}/x` })?.layer.id === layer.id)
          .forEach((name) => {
            names.add(name)
            Object.entries(layer.block.children ?? {})
              .filter(([, shape]) => shape)
              .forEach(([child]) => subdirs(join(base, name, child)).forEach((sub) => names.add(`${name}.${child}.${sub}`)))
          })
      })
      blocks.set(layer.id, names)
    })
  return blocks
}
