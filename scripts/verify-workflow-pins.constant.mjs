import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const LINE_BREAK = /\r?\n/u

export const WORKFLOWS = '.github/workflows'

export const WORKFLOW_FILE = /\.ya?ml$/u

export const REF_SEPARATOR = '@'

// A `uses:` key, as a step's first key (`- uses:`) or as a job's, its name
// bare or quoted.
export const USES_LINE = /^\s*(?:-\s+)?(?<quote>["']?)uses\k<quote>:(?<value>.*)$/u

// A YAML comment: a `#` that opens the value or follows a space.
export const COMMENT = /(?:^|\s+)#.*$/u

export const QUOTED = /^(?<quote>["'])(?<inner>.*)\k<quote>$/u

// A key whose value is a block scalar, `|` or `>` with its indicators, once
// the line's comment is stripped: the lines indented past the key's column
// are its text.
export const BLOCK_SCALAR = /:\s*[|>][-+\d]*$/u

export const INDENT = /^\s*/u

// Where a line's key starts: past its indent and a sequence dash, if any.
export const KEY_START = /^\s*(?:-\s+)?/u

export const FULL_SHA = /^[\da-f]{40}$/u

export const EXEMPT_PREFIXES = ['./', 'docker://']
