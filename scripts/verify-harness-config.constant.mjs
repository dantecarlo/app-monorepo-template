import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const SINGULAR = 1

export const HARNESS_CONFIG = '.agents/harness.config.json'

export const HARNESS_CONFIG_SCHEMA =
  '.agents/contracts/harness-config.schema.json'

// Where the merge policy lives, read by the ticket skills (verify-skills).
export const MERGE_POLICY_KEY = 'delivery.mergePolicy'

export const FINDING_KIND = Object.freeze({
  duplicate: 'duplicate-key',
  forbidden: 'forbidden',
  keyword: 'keyword',
  missing: 'missing',
  open: 'open-object',
  required: 'required',
  type: 'type',
  unknownKey: 'unknown-key',
  unreadable: 'unreadable',
  value: 'value'
})

// What each file is for, said when it is gone.
export const MISSING_WHY = {
  [HARNESS_CONFIG]:
    "the project's harness settings (its workflow, merge policy and " +
    'backend) and its identity are recorded nowhere else',
  [HARNESS_CONFIG_SCHEMA]:
    'nothing says which settings the harness config may hold'
}

// The keywords this gate reads. Annotations say something to the reader and
// judge nothing; every other keyword in the schema is a finding.
export const ANNOTATIONS = [
  '$comment',
  '$schema',
  'default',
  'description',
  'title'
]

export const ASSERTIONS = [
  'additionalProperties',
  'const',
  'else',
  'enum',
  'if',
  'items',
  'minLength',
  'properties',
  'required',
  'then',
  'type'
]

export const KEYWORDS = [...ANNOTATIONS, ...ASSERTIONS]

export const BRANCHES = ['if', 'then', 'else']

export const ROOT_POINTER = '#'

export const CLOSED = '"additionalProperties": false'

// JSON whitespace, the characters a number or a literal ends at, and the
// width of an escape's first two characters, which the scan steps over.
export const JSON_SPACE = [' ', '\t', '\n', '\r']

export const VALUE_END = [',', ']', '}']

export const QUOTE = '"'

export const ESCAPE = '\\'

export const ESCAPE_WIDTH = 2
