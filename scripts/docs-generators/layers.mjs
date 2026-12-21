// @ts-check
// ---------------------------------------------------------------------------
// layers — the generator of the src/ tree and the import matrix of the
// architecture docs (harness/architecture ARCH-07), from the layer contract
// alone, .agents/contracts/architecture.json.
//
// Two blocks, each written in whichever of its documents holds its markers:
// `layers/tree`, one line per layer with what it holds and the one helper each
// of its blocks or hooks may hold (ARCH-11), and `layers/matrix`,
// one row per layer with the layers it may import through `@/` and how far
// it reaches its own layer. verify:architecture runs the same blocks over
// these documents, so a doc that differs from the contract fails both it and
// `pnpm docs:generate --check`.
// ---------------------------------------------------------------------------

import { readArchitecture } from '../../eslint-local-rules/architecture.detect.mjs'
import { renderTable, renderTree } from './render.mjs'
import {
  CONTRACT_FILE,
  CONTRACT_TOKEN,
  EVERY_LAYER,
  FENCE_CLOSE,
  FENCE_OPEN,
  LAYERS_DOCUMENTS,
  LAYERS_ID,
  LAYER_MATRIX_BLOCK,
  LAYER_TREE_BLOCK,
  MATRIX_HEADER,
  NONE,
  OWN_SCOPE,
  SRC
} from './layers.constant.mjs'
export {
  LAYERS_DOCUMENTS,
  LAYERS_ID,
  LAYER_MATRIX_BLOCK,
  LAYER_TREE_BLOCK
} from './layers.constant.mjs'

const ticked = (/** @type {{ text: string }} */ { text }) => `\`${text}\``

const importsOf = (/** @type {{ imports: string[] }} */ { imports }) => {
  if (imports.includes(EVERY_LAYER)) return 'every layer'
  if (imports.length === 0) return NONE
  return imports.map((text) => ticked({ text })).join(', ')
}

// What a layer holds, and the one helper of each block or hook in it.
const noteOf = (
  /** @type {{ block?: any, helper?: string, holds: string }} */ {
    block,
    helper,
    holds
  }
) => {
  const name = block ? block.helper : helper
  return name
    ? `${holds}; one helper per ${block ? 'block' : 'hook'}, ${name.replace(CONTRACT_TOKEN, '<$<token>>')}`
    : holds
}

/**
 * The tree and matrix blocks of a contract, keyed by block id.
 * @param {{ contract: { layers: any[] } }} input
 * @returns {Map<string, string>}
 */
export const layerBlocks = ({ contract }) => {
  const tree = renderTree({
    entries: [
      { path: `${SRC}/` },
      ...contract.layers.map(({ block, folder, helper, holds }) => ({
        note: noteOf({ block, helper, holds }),
        path: `${SRC}/${folder}/`
      }))
    ]
  })
  const matrix = renderTable({
    header: [...MATRIX_HEADER],
    rows: contract.layers.map(({ folder, id, imports = [], own }) => [
      ticked({ text: id }),
      ticked({ text: `${SRC}/${folder}/` }),
      importsOf({ imports }),
      OWN_SCOPE[/** @type {keyof typeof OWN_SCOPE} */ (own)] ?? own
    ])
  })
  return new Map([
    [LAYER_TREE_BLOCK, [FENCE_OPEN, tree, FENCE_CLOSE].join('\n')],
    [LAYER_MATRIX_BLOCK, matrix]
  ])
}

// The blocks of the contract under `root`, or a finding when it has none.
const generateLayers = (/** @type {{ root: string }} */ { root }) => {
  const contract = readArchitecture({ root })
  if (!Array.isArray(contract?.layers)) {
    return {
      blocks: new Map(),
      findings: [`${CONTRACT_FILE} is missing or holds no layers`]
    }
  }
  return { blocks: layerBlocks({ contract }), findings: [] }
}

export const layersGenerator = Object.freeze({
  documents: [...LAYERS_DOCUMENTS],
  generate: generateLayers,
  id: LAYERS_ID
})
