// ---------------------------------------------------------------------------
// workflow-yaml.detect — a GitHub Actions workflow read by its block
// structure, for verify-workflow-hardening and its companion.
//
// A workflow becomes a tree of keys and list items: a key holds its inline
// value (with the lines that continue it, a flow collection over lines
// included), the text of its block scalar (a `run: |` script is text, never
// keys), or the entries below it. A list item at its key's column
// (`steps:` then `- run:`) is read as YAML reads it. A line that is none of
// these is returned in `unread`, never guessed at. Anchors, aliases, tags
// and complex keys are not resolved: their text is read as written.
// ---------------------------------------------------------------------------

const NOT_FOUND = -1
const FIRST_LINE = 1
const NO_COLUMN = -1
const LINE_BREAK = /\r?\n/u

// The reader's grammar: a list item, a key (bare or quoted) and its rest, a
// YAML comment (a `#` that opens the text or follows a space), a quoted
// scalar, a block scalar indicator and a document marker.
const INDENT = /^ */u
const ITEM = /^-(?: +|$)/u
const KEY =
  /^(?<key>"[^"]*"|'[^']*'|[^\s"'#?:[\]{},&*!|>%@`][^:#]*?)\s*:(?: +(?<rest>.*)|$)/u
const COMMENT = /(?:^|\s+)#.*$/u
const QUOTED = /^(?<quote>["'])(?<inner>.*)\k<quote>$/su
const BLOCK_SCALAR = /^[|>][-+\d]*$/u
const DOCUMENT_MARKER = /^(?:---|\.\.\.)\s*$/u
const OPENERS = new Set(['[', '{'])
const CLOSERS = new Set([']', '}'])
const FLOW_MAPPING = /^\{(?<body>.*)\}$/su
const FLOW_SEQUENCE = /^\[(?<body>.*)\]$/su
const ENTRY_SEPARATOR = ','
const PAIR_SEPARATOR = /:\s+|:$/u
// A quoted scalar or an expression: text whose brackets and commas are not
// flow syntax. A flow token is one of those, or any one character.
const OPAQUE = /"[^"]*"|'[^']*'|\$\{\{.*?\}\}/gsu
const FLOW_TOKEN = /"[^"]*"|'[^']*'|\$\{\{.*?\}\}|[\s\S]/gsu

// ---------------------------------------------------------------------------
// The reader: a workflow's text as a tree of keys and list items.
// ---------------------------------------------------------------------------

const withoutComment = ({ text }) => text.replace(COMMENT, '').trim()

const unquote = ({ text }) => text.match(QUOTED)?.groups.inner ?? text

const nodeAt = ({ column, item = false, key = null, line }) => ({
  block: null,
  children: [],
  column,
  contentColumn: column,
  item,
  key,
  line,
  rawLines: []
})

// How many flow brackets a value leaves open, quotes and expressions aside.
const flowDepthOf = ({ text }) =>
  [...withoutComment({ text }).replace(OPAQUE, '')].reduce(
    (depth, character) =>
      depth +
      (OPENERS.has(character) ? FIRST_LINE : 0) -
      (CLOSERS.has(character) ? FIRST_LINE : 0),
    0
  )

// The entries of a flow collection's body, split at its commas, or null when
// it nests another collection. Quotes and expressions are kept whole.
const flowEntriesOf = ({ body }) => {
  if (body.trim() === '') return []
  const entries = ['']
  for (const [token] of body.matchAll(FLOW_TOKEN)) {
    if (OPENERS.has(token)) return null
    if (token === ENTRY_SEPARATOR) {
      entries.push('')
    } else {
      entries[entries.length - FIRST_LINE] += token
    }
  }
  return entries.map((entry) => entry.trim())
}

export const valueOf = ({ node }) =>
  unquote({
    text: node.rawLines
      .map(({ text }) => withoutComment({ text }))
      .join(' ')
      .trim()
  })

const isEmptyKey = ({ node }) =>
  node.key !== null &&
  node.rawLines.length === 0 &&
  node.block === null &&
  node.children.every(({ item }) => item)

// The entry a line at `column` belongs under: a key closes every entry at
// its column or deeper; an item closes those deeper, and a sibling item, but
// stays under an empty key at its own column (`steps:` then `- run:`).
const parentFor = ({ column, item, stack }) => {
  const closes = (top) =>
    item
      ? top.column > column ||
        (top.column === column && !isEmptyKey({ node: top }))
      : top.column >= column
  while (stack.length > 1 && closes(stack.at(NOT_FOUND))) stack.pop()
  return stack.at(NOT_FOUND)
}

export const readWorkflow = ({ text }) => {
  const root = nodeAt({ column: NO_COLUMN, line: 0 })
  const stack = [root]
  const unread = []
  const scan = { flowDepth: 0, last: null, open: null }

  const addKey = ({ column, key, line, rest }) => {
    const node = nodeAt({ column, key: unquote({ text: key }), line })
    parentFor({ column, item: false, stack }).children.push(node)
    stack.push(node)
    const value = withoutComment({ text: rest ?? '' })
    if (BLOCK_SCALAR.test(value)) {
      node.block = []
      scan.open = node
    } else if (value !== '') {
      node.rawLines.push({ line, text: rest })
      scan.flowDepth = flowDepthOf({ text: rest })
    }
    scan.last = node
  }

  text.split(LINE_BREAK).forEach((source, index) => {
    const line = index + FIRST_LINE
    const column = source.match(INDENT)[0].length
    const content = source.slice(column)
    if (scan.open) {
      if (content.trim() === '' || column > scan.open.column) {
        scan.open.block.push({ line, text: source })
        return
      }
      scan.open = null
    }
    if (withoutComment({ text: content }) === '') return
    if (DOCUMENT_MARKER.test(source)) return
    const continues =
      scan.last !== null &&
      scan.last.rawLines.length > 0 &&
      (scan.flowDepth > 0 || column > scan.last.column)
    if (continues) {
      scan.last.rawLines.push({ line, text: source })
      scan.flowDepth += flowDepthOf({ text: source })
      return
    }
    const item = content.match(ITEM)
    if (item) {
      const node = nodeAt({ column, item: true, line })
      node.contentColumn = column + item[0].length
      parentFor({ column, item: true, stack }).children.push(node)
      stack.push(node)
      scan.last = node
      const rest = content.slice(item[0].length)
      const key = rest.match(KEY)
      if (key) {
        addKey({ column: node.contentColumn, line, ...key.groups })
      } else if (withoutComment({ text: rest }) !== '') {
        node.rawLines.push({ line, text: rest })
        scan.flowDepth = flowDepthOf({ text: rest })
      }
      return
    }
    const key = content.match(KEY)
    if (key) {
      addKey({ column, line, ...key.groups })
      return
    }
    unread.push({ line, text: source.trim() })
  })
  return { root, unread }
}

// ---------------------------------------------------------------------------
// What the checks read from the tree.
// ---------------------------------------------------------------------------

export const childOf = ({ key, node }) =>
  node?.children.find((child) => child.key === key) ?? null

const keyedChildren = ({ node }) =>
  node?.children.filter(({ key }) => key !== null) ?? []

// The pairs of a flow mapping, or null when it nests or a pair has no key.
const flowPairs = ({ body }) => {
  const entries = flowEntriesOf({ body })
  if (entries === null) return null
  const pairs = entries.map((entry) => {
    const at = entry.search(PAIR_SEPARATOR)
    return at === NOT_FOUND
      ? null
      : {
          key: unquote({ text: entry.slice(0, at).trim() }),
          value: unquote({
            text: entry.slice(at).replace(PAIR_SEPARATOR, '').trim()
          })
        }
  })
  return pairs.includes(null) ? null : pairs
}

// A mapping's entries, block or flow, as `{ key, line, value, nested }`, or
// null when the gate cannot read them as one.
export const entriesOf = ({ node }) => {
  if (node.block !== null) return null
  const value = valueOf({ node })
  if (value === '') {
    if (node.children.some(({ item }) => item)) return null
    return keyedChildren({ node }).map((child) => ({
      key: child.key,
      line: child.line,
      nested: child.children.length > 0 || child.block !== null,
      value: valueOf({ node: child })
    }))
  }
  const mapping = value.match(FLOW_MAPPING)
  const pairs = mapping ? flowPairs({ body: mapping.groups.body }) : null
  return (
    pairs?.map((pair) => ({ ...pair, line: node.line, nested: false })) ??
    null
  )
}

export const jobsOf = ({ root }) =>
  keyedChildren({ node: childOf({ key: 'jobs', node: root }) })

export const stepsOf = ({ job }) =>
  (childOf({ key: 'steps', node: job })?.children ?? []).filter(
    ({ item }) => item
  )

export const triggersOf = ({ root }) => {
  const on = childOf({ key: 'on', node: root })
  if (!on) return []
  const value = valueOf({ node: on })
  if (value === '') {
    return on.children.map((child) =>
      child.item ? valueOf({ node: child }) : child.key
    )
  }
  const sequence = value.match(FLOW_SEQUENCE)
  if (!sequence) return [value]
  return (flowEntriesOf({ body: sequence.groups.body }) ?? []).map(
    (entry) => unquote({ text: entry })
  )
}

// Every run: script of the tree, as its lines of text, comments kept: a `#`
// inside a quoted shell word is not a YAML comment the reader can tell apart.
export const scriptsOf = ({ node }) => [
  ...(node.key === 'run' && (node.block ?? node.rawLines).length > 0
    ? [node.block ?? node.rawLines]
    : []),
  ...node.children.flatMap((child) => scriptsOf({ node: child }))
]
