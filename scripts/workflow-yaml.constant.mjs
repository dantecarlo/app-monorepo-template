export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const NO_COLUMN = -1

export const LINE_BREAK = /\r?\n/u

// The reader's grammar: a list item, a key (bare or quoted) and its rest, a
// YAML comment (a `#` that opens the text or follows a space), a quoted
// scalar, a block scalar indicator and a document marker.
export const INDENT = /^ */u

export const ITEM = /^-(?: +|$)/u

export const KEY =
  /^(?<key>"[^"]*"|'[^']*'|[^\s"'#?:[\]{},&*!|>%@`][^:#]*?)\s*:(?: +(?<rest>.*)|$)/u

export const COMMENT = /(?:^|\s+)#.*$/u

export const QUOTED = /^(?<quote>["'])(?<inner>.*)\k<quote>$/su

export const BLOCK_SCALAR = /^[|>][-+\d]*$/u

export const DOCUMENT_MARKER = /^(?:---|\.\.\.)\s*$/u

export const OPENERS = new Set(['[', '{'])

export const CLOSERS = new Set([']', '}'])

export const FLOW_MAPPING = /^\{(?<body>.*)\}$/su

export const FLOW_SEQUENCE = /^\[(?<body>.*)\]$/su

export const ENTRY_SEPARATOR = ','

export const PAIR_SEPARATOR = /:\s+|:$/u

// A quoted scalar or an expression: text whose brackets and commas are not
// flow syntax. A flow token is one of those, or any one character.
export const OPAQUE = /"[^"]*"|'[^']*'|\$\{\{.*?\}\}/gsu

export const FLOW_TOKEN = /"[^"]*"|'[^']*'|\$\{\{.*?\}\}|[\s\S]/gsu
