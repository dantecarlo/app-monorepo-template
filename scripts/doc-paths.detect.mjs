// ---------------------------------------------------------------------------
// Shared detection for verify-doc-paths (DOCDRIFT-07). Pure: it reads the
// backticked repository paths of a Markdown text and judges them against a
// tree the caller built, so every branch is drivable from a synthetic one.
//
// A token is a repository path when its first segment is an entry of the
// repository root and it holds none of `<`, `*`, `{`, `$` or a space; a
// placeholder, a glob, an app-relative `src/` path and the prose of a
// fenced block are not paths. A `path:line` or `path:a-b` also names a line
// or a range the file must have.
// ---------------------------------------------------------------------------

const DOCS_ROOT = 'docs/'
// A repository path, with an optional `:line` or `:from-to`.
const CITATION =
  /^(?<path>[\w.@-][\w.@/-]*?)(?::(?<from>\d+)(?:-(?<to>\d+))?)?$/u
const BACKTICKED = /`(?<token>[^`\n]+)`/gu
const FENCE = /^\s*(?:`{3,}|~{3,})/u
const SKILL_FILE = /^\.claude\/skills\/[^/]+\/SKILL\.md$/u
const SPEC_FILE = /^openspec\/specs\/.+\/spec\.md$/u
// What is history or a snapshot, and is never read: an audit, an ADR, an
// archived change.
const OUTSIDE = Object.freeze(['docs/audits/', 'docs/decisions/'])
const ROOT_DOCS = Object.freeze(['AGENTS.md', 'README.md'])

// Whether a repository-relative path (forward slashes) is read by the check:
// the Markdown under docs/ beyond its audits and ADRs, AGENTS.md, README.md,
// every SKILL.md and every living spec.
export const inPathScope = ({ path }) =>
  ROOT_DOCS.includes(path) ||
  SKILL_FILE.test(path) ||
  SPEC_FILE.test(path) ||
  (path.startsWith(DOCS_ROOT) &&
    path.endsWith('.md') &&
    !OUTSIDE.some((outside) => path.startsWith(outside)))

// The repository paths a Markdown text cites in backticks, outside fenced
// blocks, with the line of the text each sits on.
export const readCitations = ({ roots, text }) => {
  let fenced = false
  return text.split(/\r?\n/u).flatMap((content, index) => {
    if (FENCE.test(content)) {
      fenced = !fenced
      return []
    }
    if (fenced) return []
    return [...content.matchAll(BACKTICKED)].flatMap(({ groups }) => {
      const token = groups.token.trim()
      if (/[<>*{}$\s]/u.test(token)) return []
      const parts = token.match(CITATION)?.groups
      if (parts === undefined) return []
      const [first] = parts.path.split('/')
      if (!roots.has(first)) return []
      return [
        {
          from: parts.from === undefined ? undefined : Number(parts.from),
          line: index + 1,
          path: parts.path,
          to: parts.to === undefined ? undefined : Number(parts.to),
          token
        }
      ]
    })
  })
}

const countLines = ({ text }) => {
  const lines = text.split(/\r?\n/u)
  return lines.at(-1) === '' ? lines.length - 1 : lines.length
}

// One finding per citation that names a path the tree lacks, a line the file
// does not have or a range that runs backwards. `tree` is
// `{ directories: Set, files: { has, get }, roots: Set }`, its paths
// repository-relative with forward slashes and no trailing slash.
export const docPathFindings = ({ docs, tree }) =>
  docs.flatMap(({ path, text }) =>
    readCitations({ roots: tree.roots, text }).flatMap((citation) => {
      const bare = citation.path.replace(/\/$/u, '')
      const finding = (detail) => [
        {
          detail: `${path}:${citation.line}: ${detail}`,
          line: citation.line,
          path
        }
      ]
      const isFile = tree.files.has(bare)
      if (!isFile && !tree.directories.has(bare)) {
        return finding(`\`${citation.token}\` does not exist`)
      }
      if (citation.from === undefined) return []
      if (!isFile) {
        return finding(`\`${citation.token}\` cites a line of a folder`)
      }
      const last = citation.to ?? citation.from
      if (citation.to !== undefined && citation.to < citation.from) {
        return finding(
          `\`${citation.token}\` is a range that ends before it starts`
        )
      }
      if (citation.from < 1) {
        return finding(
          `\`${citation.token}\` cites a line before the first`
        )
      }
      const total = countLines({ text: tree.files.get(bare) })
      return last > total
        ? finding(
            `\`${citation.token}\` cites past the end: the file has ${total} line(s)`
          )
        : []
    })
  )
