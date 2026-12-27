// ---------------------------------------------------------------------------
// Where the literal family finds its repository (harness/literals LIT-27,
// LIT-28): the nearest folder above a linted file that holds a literals
// contract, or the root a config's `settings.literals.root` names; the
// contract read there, once per root; and the layer reader of that root,
// unless `settings.literals.layout` plants one. Shared by local/no-magic-value,
// local/style-token-values and local/no-ui-literal.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import {
  layerById,
  layerOf,
  readArchitecture
} from './architecture.detect.mjs'
import {
  CONSTANT_FILE,
  CONSTANT_SUFFIX,
  CONSTANTS_ONLY_SUFFIXES
} from './literal.constant.mjs'
import {
  LITERALS_CONTRACT_FILE,
  readLiteralsContract
} from './literals-contract.detect.mjs'

// The contract of each root already read: state, written once per root.
const contracts = new Map()

const rootAbove = ({ dir }) =>
  existsSync(join(dir, LITERALS_CONTRACT_FILE))
    ? dir
    : dirname(dir) === dir
      ? null
      : rootAbove({ dir: dirname(dir) })

const contractAt = ({ root }) => {
  if (!contracts.has(root)) {
    contracts.set(
      root,
      root === null
        ? {
            contract: null,
            findings: [`${LITERALS_CONTRACT_FILE}: cannot be found above the file`]
          }
        : readLiteralsContract({ root })
    )
  }
  return contracts.get(root)
}

// The layer reader of the repository at `root`: the questions the family asks
// of the layout (LIT-28), answered from its layer contract.
export const layoutFor = ({ root }) => {
  const architecture = root === null ? null : readArchitecture({ root })
  return {
    // Whether a layer's files may hold a constant file of their own.
    allowsConstantFile: ({ layer }) =>
      (layer.suffixes ?? []).includes(CONSTANT_SUFFIX),
    // The layer that holds constants only, among those `layer` may import.
    constantsLayerOf: ({ layer }) =>
      (architecture?.layers ?? []).find(
        (candidate) =>
          (layer.imports ?? []).includes(candidate.id) &&
          !candidate.block &&
          (candidate.suffixes ?? []).length > 0 &&
          candidate.suffixes.every((suffix) => CONSTANTS_ONLY_SUFFIXES.has(suffix))
      ) ?? null,
    folderOf: ({ id }) => layerById({ contract: architecture, id })?.folder ?? null,
    // The layer, and the block and child block, a file of an app's src/ sits in.
    placeOf: ({ srcPath }) => layerOf({ contract: architecture, srcPath })
  }
}

// The files of a kind, constant files by default, that a folder of the
// repository at `root` already holds, read from its listing.
export const constantFilesFor =
  ({ root }) =>
  ({ folder, pattern = CONSTANT_FILE }) => {
    const dir = join(root ?? '', folder)
    return root !== null && existsSync(dir)
      ? readdirSync(dir).filter((name) => pattern.test(name))
      : []
  }

// The text of a file of the repository at `root`, by its repository path, or
// null when there is none. A folder's listing decides first that it is there.
export const sourcesFor =
  ({ root }) =>
  ({ path }) => {
    const file = join(root ?? '', path)
    return root !== null && existsSync(file) ? readFileSync(file, 'utf8') : null
  }

// The text of a planted file, by its repository path, or null.
const plantedSources =
  ({ sources }) =>
  ({ path }) =>
    Object.hasOwn(sources, path) ? sources[path] : null

// `{ constantFilesIn, contract, findings, layout, root, sourceAt }` for the
// file at `filename`; a config's `settings.literals` may plant the listing,
// the layout and the sources.
export const literalsContextFor = ({ filename, settings }) => {
  const own = settings?.literals ?? {}
  const root = own.root ?? rootAbove({ dir: dirname(filename) })
  const { contract, findings } = contractAt({ root })
  return {
    constantFilesIn: own.constantFilesIn ?? constantFilesFor({ root }),
    contract,
    findings,
    layout: own.layout ?? layoutFor({ root }),
    root,
    sourceAt: own.sources ? plantedSources({ sources: own.sources }) : sourcesFor({ root })
  }
}
