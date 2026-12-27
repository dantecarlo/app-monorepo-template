import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const LINE_BREAK = /\r?\n/u

export const WORKFLOWS = '.github/workflows'

export const WORKFLOW_FILE = /\.ya?ml$/u

export const DOCS = 'docs'

export const DOC_FILE = /\.md$/u

// A fence that opens a yaml block (```yaml, ~~~yml), and any fence.
export const YAML_FENCE = /^\s*(?<fence>```|~~~)\s*ya?ml\b/iu

export const FENCE = /^\s*(?<fence>```|~~~)/u

export const KEY = /^\s*(?:-\s+)?(?<quote>["']?)continue-on-error\k<quote>\s*:(?<value>.*)$/u

export const COMMENT = /(?:^|\s+)#.*$/u

export const QUOTED = /^(?<quote>["'])(?<inner>.*)\k<quote>$/u

export const OFF = 'false'

export const BLOCK_SCALAR = /:\s*[|>][-+\d]*$/u

export const INDENT = /^\s*/u

export const KEY_START = /^\s*(?:-\s+)?/u
