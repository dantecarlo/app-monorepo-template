export const LAYERS_ID = 'layers'

export const LAYER_TREE_BLOCK = `${LAYERS_ID}/tree`

export const LAYER_MATRIX_BLOCK = `${LAYERS_ID}/matrix`

export const LAYERS_DOCUMENTS = Object.freeze([
  'docs/architecture/web.md',
  'docs/architecture/mobile.md',
  'docs/architecture/shared.md',
  '.claude/skills/arch/SKILL.md'
])

export const CONTRACT_FILE = '.agents/contracts/architecture.json'

// A name the contract leaves open, such as `{Name}`.
export const CONTRACT_TOKEN = /\{(?<token>\w+)\}/gu

export const SRC = 'src'

export const EVERY_LAYER = '*'

export const NONE = '—'

export const FENCE_OPEN = '```text'

export const FENCE_CLOSE = '```'

export const MATRIX_HEADER = Object.freeze([
  'Layer',
  'Folder',
  'May import through `@/`',
  'Its own layer'
])

// How far a file reaches its own layer, by the contract's `own` value.
export const OWN_SCOPE = Object.freeze({
  any: 'any file of it',
  block: 'its own block only',
  none: 'none'
})
