#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-doc-paths — every repository path a doc cites exists (DOCDRIFT-07).
//
// Reads the Markdown under docs/ (beyond its audits and ADRs), AGENTS.md,
// README.md, every SKILL.md and every living spec, and fails on a backticked
// repository path the tree lacks, on a `path:line` or `path:a-b` whose line
// the file does not have, and on a range that runs backwards. The tree is
// what git tracks plus what it does not ignore, so a checkout and CI agree.
//
// It does not judge that a cited line holds what the sentence says, nor read
// a link target or a path outside backticks; those stay with the sync of
// the doc.
//
// Usage:
//   node scripts/verify-doc-paths.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { docPathFindings, inPathScope } from './doc-paths.detect.mjs'
import { gitFreeEnv } from './git-free-env.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT_FLAG = '--root'
const NUL = '\0'

// Every file git tracks or would add, repository-relative, forward slashes.
const listFiles = ({ root }) => {
  const result = spawnSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: root, encoding: 'utf8', env: gitFreeEnv(), maxBuffer: 1 << 28 }
  )
  if (result.status !== 0) {
    throw new Error(`git ls-files failed in ${root}: ${result.stderr}`)
  }
  return result.stdout.split(NUL).filter((path) => path !== '')
}

const buildTree = ({ paths, root }) => {
  const files = new Set(paths)
  const directories = new Set(
    paths.flatMap((path) => {
      const parts = path.split('/')
      return parts
        .slice(0, -1)
        .map((_, i) => parts.slice(0, i + 1).join('/'))
    })
  )
  return {
    directories,
    files: {
      get: (path) => readFileSync(join(root, path), 'utf8'),
      has: (path) => files.has(path)
    },
    roots: new Set(paths.map((path) => path.split('/')[0]))
  }
}

const main = () => {
  const index = process.argv.indexOf(ROOT_FLAG)
  const root =
    index === -1 ? resolve(HERE, '..') : resolve(process.argv[index + 1])
  const paths = listFiles({ root })
  const docs = paths
    .filter((path) => inPathScope({ path }))
    .map((path) => ({
      path,
      text: readFileSync(join(root, path), 'utf8')
    }))
  const findings = docPathFindings({
    docs,
    tree: buildTree({ paths, root })
  })
  findings.forEach(({ detail }) =>
    console.error(`verify-doc-paths: ${detail}`)
  )
  console.log(
    `verify-doc-paths: ${findings.length === 0 ? 'PASS' : 'FAIL'} — read ` +
      `${docs.length} doc(s): every backticked repository path exists and ` +
      'every cited line is in range. NOT covered: whether the cited line ' +
      'holds what the sentence says; a path outside backticks; a link ' +
      'target; a path whose first segment is not an entry of the repository ' +
      'root, such as an app-relative src/ path; audits, ADRs and archived ' +
      'changes, which are not read.'
  )
  if (findings.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(HERE, 'verify-doc-paths.mjs')
) {
  main()
}
