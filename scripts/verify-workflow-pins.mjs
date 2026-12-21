#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-workflow-pins — every action a workflow runs is pinned to a commit.
//
// A tag such as `v4` is a name its owner can move: the next run of a
// workflow that says `actions/checkout@v4` runs whatever commit the tag names
// by then, and so does every project that inherits the workflow from this
// template. A full 40-character commit SHA names one commit for good. The
// gate reads every workflow under .github/workflows/ and refuses a `uses:`
// whose ref is anything else: a tag, a branch, a short SHA, or no ref at
// all. A local action (`./...`) and a Docker image (`docker://...`) are
// exempt: the first is in the repository, the second is no git ref.
//
// The tag a SHA was resolved from stays on its line as a comment, as in
// `# v4.4.0`, for the reader; the gate does not read it. A line inside any
// block scalar (`|` or `>`, a `run: |` script or a `name: >-` alike) is text,
// not a key, and is not judged; a key written in quotes (`"uses":`) is.
//
// Usage:
//   node scripts/verify-workflow-pins.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { defineGate, reportGate } from './gate/gate.mjs'
import {
  BLOCK_SCALAR,
  COMMENT,
  EXEMPT_PREFIXES,
  FIRST_LINE,
  FULL_SHA,
  HERE,
  INDENT,
  KEY_START,
  LINE_BREAK,
  NOT_FOUND,
  QUOTED,
  REF_SEPARATOR,
  ROOT_FLAG,
  USES_LINE,
  WORKFLOWS,
  WORKFLOW_FILE
} from './verify-workflow-pins.constant.mjs'

const indentOf = ({ line }) => line.match(INDENT)[0].length

const keyColumnOf = ({ line }) => line.match(KEY_START)[0].length

const withoutComment = ({ text }) => text.replace(COMMENT, '').trim()

const valueOf = ({ raw }) => {
  const text = withoutComment({ text: raw })
  return text.match(QUOTED)?.groups.inner ?? text
}

// A comment-only line, or one whose `: |` sits in its comment, opens none.
const opensBlock = ({ line }) => {
  const content = withoutComment({ text: line })
  return content !== '' && BLOCK_SCALAR.test(content)
}

// Every `uses:` key of a workflow, with its line number, skipping the text
// of a block scalar: the lines indented past the column of the key that
// opens it, `- name: >-` included, whose key starts past the dash.
export const usesOf = ({ text }) => {
  const found = []
  const block = { indent: null }
  text.split(LINE_BREAK).forEach((line, index) => {
    if (block.indent !== null) {
      if (line.trim() === '' || indentOf({ line }) > block.indent) return
      block.indent = null
    }
    if (opensBlock({ line })) block.indent = keyColumnOf({ line })
    const match = line.match(USES_LINE)
    if (match) {
      found.push({
        line: index + FIRST_LINE,
        value: valueOf({ raw: match.groups.value })
      })
    }
  })
  return found
}

const isExempt = ({ value }) =>
  EXEMPT_PREFIXES.some((prefix) => value.startsWith(prefix))

const judgeUse = ({ line, path, value }) => {
  if (isExempt({ value })) return []
  const at = value.lastIndexOf(REF_SEPARATOR)
  const where = `${path}:${line}: uses: ${value}`
  if (at === NOT_FOUND) {
    return [
      {
        detail: `${where} names no ref, so it runs whatever the default branch holds`,
        line,
        path
      }
    ]
  }
  const ref = value.slice(at + REF_SEPARATOR.length)
  return FULL_SHA.test(ref)
    ? []
    : [
        {
          detail: `${where} is pinned to ${ref}, not to a full 40-character commit SHA`,
          line,
          path
        }
      ]
}

export const gate = defineGate({
  claims:
    `every uses: of every workflow under ${WORKFLOWS}/ (.yml or .yaml), ` +
    'a step and a reusable workflow alike, its key and its value quoted or ' +
    'not, is pinned to a full 40-character commit SHA; a local action (./) ' +
    'and a Docker image (docker://) are exempt, and a line inside a block ' +
    'scalar (| or >, a comment never opening one) is not a key.',
  id: 'verify-workflow-pins',
  notCovered:
    'whether a SHA exists, is the commit its tag comment names, or comes ' +
    'from an owner worth trusting, which the gate cannot see offline; the ' +
    'action.yml of a composite action outside the workflows folder and the ' +
    'actions it calls; a uses: written in flow style ({ uses: ... }) or ' +
    'split over lines; the image tag a docker:// ref names; and the ' +
    'actions a pinned action runs in turn.',
  run: ({ workflows }) =>
    workflows.flatMap(({ path, text }) =>
      usesOf({ text }).flatMap(({ line, value }) =>
        judgeUse({ line, path, value })
      )
    )
})

export const collectContext = ({ root }) => {
  const directory = join(root, WORKFLOWS)
  if (!existsSync(directory)) return { workflows: [] }
  return {
    workflows: readdirSync(directory)
      .filter((name) => WORKFLOW_FILE.test(name))
      .sort()
      .map((name) => ({
        path: `${WORKFLOWS}/${name}`,
        text: readFileSync(join(directory, name), 'utf8')
      }))
  }
}

const readRoot = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  return index === NOT_FOUND
    ? resolve(HERE, '..')
    : resolve(process.argv[index + 1])
}

const main = () => {
  const context = collectContext({ root: readRoot() })
  const uses = context.workflows.reduce(
    (count, { text }) => count + usesOf({ text }).length,
    0
  )

  reportGate({
    context,
    denominator:
      `${uses} uses: line(s) across ${context.workflows.length} workflow ` +
      `file(s) under ${WORKFLOWS}`,
    gate
  })
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'verify-workflow-pins.mjs')
) {
  main()
}
