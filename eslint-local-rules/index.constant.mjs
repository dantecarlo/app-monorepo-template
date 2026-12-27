import { SRC_ALIAS } from './package-src-alias.detect.mjs'
import { fileURLToPath } from 'node:url'
// The last code point of ASCII: a name with a character above it is not
// ASCII.
export const ASCII_MAX_CODE_POINT = 0x7f

export const USE_STATE_NAME = 'useState'

// Array methods that PRODUCE a new shape when their result is captured. .find
// returns a single element (not a new collection) and is intentionally omitted:
// `const x = list.find(...)` is a lookup, not a view-model transform.
export const DERIVATION_METHODS = new Set([
  'filter',
  'flatMap',
  'map',
  'reduce',
  'sort'
])

// Handler attribute names look like onPress / onClick / onChange (on + Cap).
export const ON_HANDLER_ATTR_RE = /^on[A-Z]/

// Handler variable names look like handleSubmit / onSelect.
export const HANDLER_VAR_RE = /^(handle|on)[A-Z]/

export const CORE_OWN_PREFIXES = [SRC_ALIAS, './', '../']

// The kind of violation local/style-token-values reports for a raw colour,
// and the id of its suggestion of the one token that holds it.
export const RAW_COLOUR_KIND = 'rawColor'
export const USE_TOKEN_MESSAGE_ID = 'useToken'

export const LOOK_HOME =
  "Render the component block that owns this look (components/ui, or a block in the screen's own components/), or add it there as a variant (AGENTS.md § Styling lives in the components)."

export const SEAM_ROOT = fileURLToPath(new URL('..', import.meta.url))

export const NO_SEAM = 'no file yet'

export const WORKSPACE_ROOT_SCHEMA = [
  {
    additionalProperties: false,
    properties: { workspaceRoot: { type: 'string' } },
    type: 'object'
  }
]
