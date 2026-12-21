// ---------------------------------------------------------------------------
// Shared detection for verify-doc-paths (DOCDRIFT-07). Pure: it reads the
// backticked repository paths of a Markdown text and judges them against a
// tree the caller built, so every branch is drivable from a synthetic one.
//
// A token is a repository path when its first segment is an entry of the
// repository root, or, in a SKILL.md, of its own folder, where Claude Code
// resolves a skill's relative paths from; a citation of a skill resolves
// against the root first and then against that folder and it holds none of `<`, `*`, `{`, `$` or a space; a
// placeholder, a glob, an app-relative `src/` path and the prose of a
// fenced block are not paths. A `path:line` or `path:a-b` also names a line
// or a range the file must have.
// ---------------------------------------------------------------------------

import {
  BACKTICKED,
  CITATION,
  DOCS_ROOT,
  FENCE,
  OUTSIDE,
  ROOT_DOCS,
  SKILL_FILE,
  SPEC_FILE
} from './doc-paths.constant.mjs'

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
  const state = { fenced: false }
  return text.split(/\r?\n/u).flatMap((content, index) => {
    if (FENCE.test(content)) {
      state.fenced = !state.fenced
      return []
    }
    if (state.fenced) return []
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
// `{ childrenOf, directories: Set, files: Set, read, roots: Set }`, its
// paths repository-relative with forward slashes and no trailing slash;
// `childrenOf` takes `{ directory }` and `read` takes `{ path }`.
export const docPathFindings = ({ docs, tree }) =>
  docs.flatMap(({ path, text }) => {
    const base = SKILL_FILE.test(path)
      ? path.replace(/\/SKILL\.md$/u, '')
      : null
    const roots =
      base === null
        ? tree.roots
        : new Set([...tree.roots, ...tree.childrenOf({ directory: base })])
    return readCitations({ roots, text }).flatMap((citation) => {
      const cited = citation.path.replace(/\/$/u, '')
      const bare =
        [cited, ...(base === null ? [] : [`${base}/${cited}`])].find(
          (candidate) =>
            tree.files.has(candidate) || tree.directories.has(candidate)
        ) ?? cited
      const finding = ({ detail }) => [
        {
          detail: `${path}:${citation.line}: ${detail}`,
          line: citation.line,
          path
        }
      ]
      const isFile = tree.files.has(bare)
      if (!isFile && !tree.directories.has(bare)) {
        return finding({ detail: `\`${citation.token}\` does not exist` })
      }
      if (citation.from === undefined) return []
      if (!isFile) {
        return finding({
          detail: `\`${citation.token}\` cites a line of a folder`
        })
      }
      const last = citation.to ?? citation.from
      if (citation.to !== undefined && citation.to < citation.from) {
        return finding({
          detail: `\`${citation.token}\` is a range that ends before it starts`
        })
      }
      if (citation.from < 1) {
        return finding({
          detail: `\`${citation.token}\` cites a line before the first`
        })
      }
      const total = countLines({ text: tree.read({ path: bare }) })
      return last > total
        ? finding({
            detail: `\`${citation.token}\` cites past the end: the file has ${total} line(s)`
          })
        : []
    })
  })

// The tree `docPathFindings` judges against, built from every repository
// path and a reader of one file's text: the folders those paths imply, the
// entries of the root, and the entries each folder holds.
export const treeOfPaths = ({ paths, read }) => {
  const files = new Set(paths)
  const children = new Map()
  const directories = new Set()
  paths.forEach((path) => {
    const parts = path.split('/')
    parts.forEach((part, index) => {
      const parent = parts.slice(0, index).join('/')
      if (!children.has(parent)) children.set(parent, new Set())
      children.get(parent).add(part)
      if (index < parts.length - 1) {
        directories.add(parts.slice(0, index + 1).join('/'))
      }
    })
  })
  return {
    childrenOf: ({ directory }) => [...(children.get(directory) ?? [])],
    directories,
    files,
    read,
    roots: new Set(children.get('') ?? [])
  }
}
