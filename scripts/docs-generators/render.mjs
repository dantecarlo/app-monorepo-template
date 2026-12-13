// @ts-check
// ---------------------------------------------------------------------------
// The renderers every generator of scripts/docs-generators/ shares
// (DOCDRIFT-06): a Markdown table, a folder tree and a frontmatter read.
// Each is pure and deterministic, so the text a generator writes is the same
// on every run and on every platform: rows keep the order the caller gives,
// a tree is sorted, no line ends in a space and the line ending is LF.
// ---------------------------------------------------------------------------

const CELL_BREAK = /\s*\r?\n\s*/gu
const PIPE = /\|/gu
const ESCAPED_PIPE = String.fromCharCode(92, 124)
const FRONTMATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---(?:\r?\n|$)/u
const KEY_LINE = /^(?<key>[A-Za-z][\w-]*):(?:\s+(?<value>.*))?$/u
const BLOCK_SCALAR = /^[>|][+-]?$/u
const TREE_BRANCH = '├── '
const TREE_LAST = '└── '
const TREE_PIPE = '│   '
const TREE_GAP = '    '

const cell = (/** @type {string} */ text) =>
  text.replace(CELL_BREAK, ' ').replace(PIPE, ESCAPED_PIPE).trim()

/**
 * A Markdown table: `header` cells, then one row per entry of `rows`.
 * @param {{ header: string[], rows: string[][] }} input
 */
export const renderTable = ({ header, rows }) =>
  [
    `| ${header.map(cell).join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`)
  ].join('\n')

/**
 * A folder tree drawn with box characters. A path ending in `/` is a
 * folder; `note` is written after the name, beginning with `# `.
 * @param {{ entries: { note?: string, path: string }[] }} input
 */
export const renderTree = ({ entries }) => {
  /** @type {Map<string, any>} */
  const top = new Map()
  for (const { note, path } of entries) {
    const parts = path.split('/').filter((part) => part !== '')
    const isFolder = path.endsWith('/')
    parts.reduce((level, part, index) => {
      const last = index === parts.length - 1
      const name = last && !isFolder ? part : `${part}/`
      if (!level.has(name)) level.set(name, { children: new Map() })
      const node = level.get(name)
      if (last && note !== undefined) node.note = note
      return node.children
    }, top)
  }
  /** @type {string[]} */
  const out = []
  const draw = (
    /** @type {Map<string, any>} */ level,
    /** @type {string} */ prefix
  ) => {
    const names = [...level.keys()].sort()
    names.forEach((name, index) => {
      const lastOne = index === names.length - 1
      const node = level.get(name)
      const note = node.note === undefined ? '' : `  # ${node.note}`
      out.push(
        `${prefix}${lastOne ? TREE_LAST : TREE_BRANCH}${name}${note}`
      )
      draw(node.children, `${prefix}${lastOne ? TREE_GAP : TREE_PIPE}`)
    })
  }
  draw(top, '')
  return out.join('\n')
}

/**
 * The top-level keys of a Markdown file's frontmatter, each a string:
 * a plain scalar, or a `>`, `>-`, `|` block, whose lines are joined by a
 * space (folded) or a newline (literal). Returns an empty object when the
 * file has no frontmatter.
 * @param {{ text: string }} input
 * @returns {Record<string, string>}
 */
export const readFrontmatter = ({ text }) => {
  const body = text.match(FRONTMATTER)?.groups?.body
  if (body === undefined) return {}
  /** @type {Record<string, string>} */
  const values = {}
  const lines = body.split(/\r?\n/u)
  /** @param {{ index: number }} cursor */
  const read = ({ index }) => {
    if (index >= lines.length) return
    const match = lines[index].match(KEY_LINE)
    if (match?.groups === undefined) {
      read({ index: index + 1 })
      return
    }
    const { key } = match.groups
    const value = (match.groups.value ?? '').trim()
    if (!BLOCK_SCALAR.test(value)) {
      values[key] = value.replace(/^(["'])(.*)\1$/u, '$2')
      read({ index: index + 1 })
      return
    }
    const rest = lines.slice(index + 1)
    const stop = rest.findIndex((line) => !/^(\s|$)/u.test(line))
    const end = stop === -1 ? lines.length : index + 1 + stop
    values[key] = lines
      .slice(index + 1, end)
      .map((line) => line.trim())
      .filter((line) => line !== '')
      .join(value.startsWith('|') ? '\n' : ' ')
    read({ index: end })
  }
  read({ index: 0 })
  return values
}

/**
 * The first sentence of a text: up to the first full stop followed by a
 * space or the end, or the whole text when it holds none.
 * @param {{ text: string }} input
 */
export const firstSentence = ({ text }) =>
  text
    .replace(/\s+/gu, ' ')
    .trim()
    .match(/^.*?(?:\.(?=\s|$)|$)/u)?.[0] ?? ''
