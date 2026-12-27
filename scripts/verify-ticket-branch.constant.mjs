import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const BRANCH_FLAG = '--branch'

export const BODY_FLAG = '--body'

export const LAYER_FLAG = '--layer'

export const NOT_FOUND = -1

export const TYPE_SEPARATOR = '/'

export const SLUG_SEPARATOR = '-'

export const LIST_SEPARATOR = ','

export const LINE_BREAK = /\r?\n/u

export const UNICODE = 'u'

export const LAYER_PATH = 'docs/process/ticket-flow.md'

export const IDENTITY_INFO = 'json ticket-identity'

export const BRANCH_SHAPE = '<type>/<id>-<slug>'

export const OPTIONAL_SLUG_SHAPE = `<type>/<id> or ${BRANCH_SHAPE}`

export const SLUG_RULE = Object.freeze({
  optional: 'optional',
  required: 'required'
})

// The three fields of a ticket identity, each with the flag that replaces
// it on the command line.
export const IDENTITY_FIELDS = Object.freeze({
  branchTypes: '--types',
  idPattern: '--id-pattern',
  slug: '--slug'
})

export const TICKET_TYPES = Object.freeze(['feature', 'fix', 'tech', 'chore'])

// A number, or an upper-case key, a hyphen and a number.
export const DEFAULT_IDENTITY = Object.freeze({
  branchTypes: TICKET_TYPES,
  idPattern: '\\d+|[A-Z][A-Z0-9]*-\\d+',
  slug: SLUG_RULE.required
})

export const DEFAULT_ID_WORDS = 'a number or an upper-case key and a number'

export const FINDING_KIND = Object.freeze({
  body: 'body',
  id: 'id',
  identity: 'identity',
  shape: 'shape',
  slug: 'slug',
  type: 'type'
})

export const NUMBER_ID = /^\d+$/u

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

export const BRANCH_TYPE = /^[^\s/]+$/u

export const NUMBER_REFERENCE = /#\d+/gu

export const WHITESPACE = /\s/u

export const PATTERN_CHARACTERS = /[$()*+.?[\\\]^{|}]/gu

export const BLOCK_OPEN = /^\s*(?<fence>`{3,})\s*json\s+ticket-identity\s*$/u

export const BLOCK_CLOSE = /^\s*(?<fence>`{3,})\s*$/u

export const KEY_BEFORE = '(?<![\\p{L}\\p{N}-])'

export const NO_DIGIT_AFTER = '(?!\\p{N})'
