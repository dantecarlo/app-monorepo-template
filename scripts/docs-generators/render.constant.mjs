export const CELL_BREAK = /\s*\r?\n\s*/gu

export const PIPE = /\|/gu

export const FRONTMATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---(?:\r?\n|$)/u

export const KEY_LINE = /^(?<key>[A-Za-z][\w-]*):(?:\s+(?<value>.*))?$/u

export const BLOCK_SCALAR = /^[>|][+-]?$/u

export const TREE_BRANCH = '├── '

export const TREE_LAST = '└── '

export const TREE_PIPE = '│   '

export const TREE_GAP = '    '
