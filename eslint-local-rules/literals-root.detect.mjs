// ---------------------------------------------------------------------------
// Where the literal family finds its repository (harness/literals LIT-27,
// LIT-28): the nearest folder above a linted file that holds a literals
// contract, or the root a config's `settings.literals.root` names; the
// contract read there, once per root; and the layer reader of that root,
// unless `settings.literals.layout` plants one. Shared by local/no-magic-value,
// local/style-token-values and local/no-ui-literal.
// ---------------------------------------------------------------------------

import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { layerById, readArchitecture } from './architecture.detect.mjs'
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
// of the layout, answered from its layer contract.
const layoutAt = ({ root }) => {
  const architecture = root === null ? null : readArchitecture({ root })
  return {
    folderOf: ({ id }) => layerById({ contract: architecture, id })?.folder ?? null
  }
}

// `{ contract, findings, layout, root }` for the file at `filename`.
export const literalsContextFor = ({ filename, settings }) => {
  const own = settings?.literals ?? {}
  const root = own.root ?? rootAbove({ dir: dirname(filename) })
  const { contract, findings } = contractAt({ root })
  return { contract, findings, layout: own.layout ?? layoutAt({ root }), root }
}
