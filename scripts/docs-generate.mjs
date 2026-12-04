#!/usr/bin/env node
// @ts-check
// ---------------------------------------------------------------------------
// docs-generate — writes the generated parts of the documentation, and checks
// they are current (TMPL-07).
//
// A generator, registered in scripts/docs-generators/index.mjs, names the
// documents it writes into and returns its blocks, keyed by id, and any
// finding about its sources. A document holds a block between two marker
// lines, each alone on its line; a block is written in whichever of the
// generator's documents holds its markers, so one source can fill blocks in
// several documents:
//
//   <!-- generated:<id> -->
//   ...the block, written by the generator...
//   <!-- /generated:<id> -->
//
// Only the text between the markers is the generator's; the text around
// them is written by hand and never touched. A block whose source a pruned
// capability removed is gone with its markers, which the capability's
// region removed, so nothing is reported for it; nor for a document of the
// generator that is not in the tree, which a pruned capability removed.
//
// Usage:
//   node scripts/docs-generate.mjs          # write every block
//   node scripts/docs-generate.mjs --check  # fail if a block is stale
//
// Both modes fail on a generator's finding, on a block none of the
// generator's documents has markers for, and on markers no block fills; the
// check also fails on a block whose text differs from what its generator
// writes.
// ---------------------------------------------------------------------------

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { GENERATORS } from './docs-generators/index.mjs'

const CHECK_FLAG = '--check'
const CRLF = '\r\n'
const LF = '\n'
const BLOCK_RE =
  /^<!-- generated:(?<id>[\w./-]+) -->\n(?<body>[\s\S]*?)^<!-- \/generated:\k<id> -->$/gmu
const REGENERATE_HINT = 'run `pnpm docs:generate` and commit the result'

// The text a block holds between its markers: the generated text with a
// blank line on each side, so the markers stay their own Markdown blocks.
export const blockBodyOf = ({ text }) => `\n${text.trimEnd()}\n\n`

// The blocks of a Markdown text, by id, in their order.
export const blocksOf = ({ markdown }) =>
  new Map(
    [...markdown.matchAll(BLOCK_RE)].map((match) => [
      match.groups?.id ?? '',
      match.groups?.body ?? ''
    ])
  )

// A document with every block of `blocks` written between its markers, the
// ids whose text changed, the ids with no markers and the markers of
// `prefix` no block fills. The text outside the markers is kept as it is.
export const applyBlocks = ({ blocks, markdown, prefix }) => {
  const lineEnding = markdown.includes(CRLF) ? CRLF : LF
  const text = markdown.replaceAll(CRLF, LF)
  const present = blocksOf({ markdown: text })
  const stale = []
  const written = text.replace(BLOCK_RE, (whole, id, body) => {
    if (!blocks.has(id)) return whole
    const next = blockBodyOf({ text: blocks.get(id) })
    if (next === body) return whole
    stale.push(id)
    return `<!-- generated:${id} -->\n${next}<!-- /generated:${id} -->`
  })
  return {
    markdown: written.replaceAll(LF, lineEnding),
    orphaned: [...present.keys()].filter(
      (id) => id.startsWith(`${prefix}/`) && !blocks.has(id)
    ),
    stale,
    unmarked: [...blocks.keys()].filter((id) => !present.has(id))
  }
}

// Runs every generator under `root`; writes the documents unless `check`.
// Returns one line per problem, empty when every block is current. A block
// no existing document marks is a problem only when every document of the
// generator exists: a missing one may have held its markers.
export const runGenerators = ({ check, generators, root }) =>
  generators.flatMap((generator) => {
    const { blocks, findings } = generator.generate({ root })
    const documents = generator.documents.filter((document) =>
      existsSync(join(root, document))
    )
    const marked = new Set()
    const problems = documents.flatMap((document) => {
      const path = join(root, document)
      const markdown = readFileSync(path, 'utf8')
      const applied = applyBlocks({
        blocks,
        markdown,
        prefix: generator.id
      })
      const present = blocksOf({ markdown: markdown.replaceAll(CRLF, LF) })
      for (const id of present.keys()) marked.add(id)
      if (!check && applied.stale.length > 0) {
        writeFileSync(path, applied.markdown)
      }
      return [
        ...applied.orphaned.map(
          (id) =>
            `${document}: the markers of ${id} hold a block no generator writes`
        ),
        ...(check
          ? applied.stale.map(
              (id) =>
                `${document}: the block ${id} is stale: ${REGENERATE_HINT}`
            )
          : [])
      ]
    })
    const complete = documents.length === generator.documents.length
    const unmarked = complete
      ? [...blocks.keys()].filter((id) => !marked.has(id))
      : []
    return [
      ...findings.map((finding) => `${generator.id}: ${finding}`),
      ...unmarked.map(
        (id) =>
          `${generator.documents.join(', ')}: no <!-- generated:${id} --> markers for the block ${id}`
      ),
      ...problems
    ]
  })

const isMain = () =>
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain()) {
  const check = process.argv.includes(CHECK_FLAG)
  const root = resolve(import.meta.dirname, '..')
  const problems = runGenerators({ check, generators: GENERATORS, root })
  for (const problem of problems)
    console.error(`docs:generate: ${problem}`)
  if (problems.length > 0) process.exit(1)
  console.log(
    `docs:generate: ${GENERATORS.length} generator(s), every block ${check ? 'current' : 'written'}`
  )
}
