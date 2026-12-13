// @ts-check
// ---------------------------------------------------------------------------
// layers — the generator of the src/ tree and the import matrix of the
// architecture docs (harness/architecture ARCH-07), from the layer contract
// alone, .agents/contracts/architecture.json.
//
// Two blocks, each written in whichever of its documents holds its markers:
// `layers/tree`, one line per layer with what it holds, and `layers/matrix`,
// one row per layer with the layers it may import through `@/` and how far
// it reaches its own layer. verify:architecture runs the same blocks over
// these documents, so a doc that differs from the contract fails both it and
// `pnpm docs:generate --check`.
// ---------------------------------------------------------------------------

import { readArchitecture } from '../../eslint-local-rules/architecture.detect.mjs'
import { renderTable, renderTree } from './render.mjs'

export const LAYERS_ID = 'layers'
export const LAYER_TREE_BLOCK = `${LAYERS_ID}/tree`
export const LAYER_MATRIX_BLOCK = `${LAYERS_ID}/matrix`
export const LAYERS_DOCUMENTS = Object.freeze([
  'docs/architecture/web.md',
  'docs/architecture/mobile.md',
  'docs/architecture/shared.md',
  '.claude/skills/arch/SKILL.md'
])

const CONTRACT_FILE = '.agents/contracts/architecture.json'
const SRC = 'src'
const EVERY_LAYER = '*'
const NONE = '—'
const FENCE_OPEN = '```text'
const FENCE_CLOSE = '```'
const MATRIX_HEADER = Object.freeze([
  'Layer',
  'Folder',
  'May import through `@/`',
  'Its own layer'
])
// How far a file reaches its own layer, by the contract's `own` value.
const OWN_SCOPE = Object.freeze({
  any: 'any file of it',
  block: 'its own block only',
  none: 'none'
})

const ticked = (/** @type {string} */ text) => `\`${text}\``

const importsOf = (/** @type {string[]} */ imports) => {
  if (imports.includes(EVERY_LAYER)) return 'every layer'
  if (imports.length === 0) return NONE
  return imports.map(ticked).join(', ')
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
      ...contract.layers.map(({ folder, holds }) => ({
        note: holds,
        path: `${SRC}/${folder}/`
      }))
    ]
  })
  const matrix = renderTable({
    header: [...MATRIX_HEADER],
    rows: contract.layers.map(({ folder, id, imports = [], own }) => [
      ticked(id),
      ticked(`${SRC}/${folder}/`),
      importsOf(imports),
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
