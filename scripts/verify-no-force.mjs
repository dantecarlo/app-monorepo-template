#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-no-force — the sweep of the LAW "A check is never forced or skipped"
// (AGENTS.md; harness/lint-rules LINT-11) over every tracked file: shell
// scripts and git hooks, PowerShell scripts, CI workflows, JSON configs, the
// shell fences of the docs, and JavaScript and TypeScript source. The no-force
// hook refuses an agent's own command; this refuses the same force written
// down in a file. A registered exception of AGENTS.md passes only in the files
// its glob names. A sweep that has nothing to read fails: a git that fails or
// lists nothing, and a --path no reader takes.
//
// Run: pnpm verify:no-force, or pnpm verify:no-force --path <file> for one
// file.
// ---------------------------------------------------------------------------

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'

import { defineGate, reportGate } from './gate/gate.mjs'
import { gitFreeEnv } from './git-free-env.mjs'
import {
  GLOB_SPECIAL,
  LISTING_BYTES,
  PATH_FLAG,
  REGISTERED_EXCEPTIONS,
  REPO_ROOT
} from './verify-no-force.constant.mjs'
import { isSwept, sweepFile } from './verify-no-force.detect.mjs'

// `**` crosses folders, `*` stays inside one.
const globToRegExp = ({ glob }) =>
  new RegExp(
    `^${glob
      .split('**')
      .map((part) =>
        part
          .split('*')
          .map((piece) => piece.replaceAll(GLOB_SPECIAL, '\\$&'))
          .join('[^/]*')
      )
      .join('.*')}$`,
    'u'
  )

const isRegistered = ({ finding, path }) =>
  REGISTERED_EXCEPTIONS.some(
    ({ glob, option, program }) =>
      finding.option === option &&
      (finding.program ?? '').endsWith(program) &&
      globToRegExp({ glob }).test(path)
  )

export const gate = defineGate({
  claims:
    'no tracked file forces or skips a check: no shell script, git hook, ' +
    'PowerShell script, CI workflow step, JSON config command, shell fence ' +
    'of a doc, or JavaScript and TypeScript process call passes a force or ' +
    'skip option the no-force hook refuses, no workflow continues on error, ' +
    'no call gets `force: true`, no test is skipped or left todo, and no ' +
    'comment holds an inline lint, TypeScript, formatter or coverage ' +
    'directive; a command the hook cannot read and a JSON file that does ' +
    'not parse fail; the registered exceptions of AGENTS.md pass in their ' +
    'own files only.',
  id: 'verify-no-force',
  notCovered:
    'a command a file builds at run time from values it does not write in ' +
    'the call, which is read word for word with those values as plain ' +
    'words; an options object built apart from the call it reaches; a ' +
    'test skipped at run time through its context (`t.skip()`); a ' +
    'force in a file no reader takes (YAML other than the workflows, TOML, ' +
    'SQL); and, as the hook, a force only the first of which a command ' +
    'reports until it is fixed.',
  run: ({ files }) =>
    files.flatMap(({ path, text }) =>
      sweepFile({ path, text })
        .filter((finding) => !isRegistered({ finding, path }))
        .map(({ detail, fix, line }) => `${path}:${line} — ${detail}: ${fix}`)
    )
})

// The tracked files of `root` a reader takes: { paths }, or { problem } when
// git fails or lists none. A sweep over nothing finds nothing, which is no
// pass.
export const trackedPaths = ({ root }) => {
  const { error, status, stderr, stdout } = spawnSync(
    'git',
    ['ls-files', '-z'],
    {
      cwd: root,
      encoding: 'utf8',
      env: gitFreeEnv(),
      maxBuffer: LISTING_BYTES
    }
  )
  if (error !== undefined || status !== 0) {
    return { problem: `git ls-files failed: ${error?.message ?? stderr.trim()}` }
  }
  const paths = stdout.split('\0').filter((path) => path !== '')
  if (paths.length === 0) return { problem: 'git ls-files lists no file' }
  const swept = paths.filter((path) => isSwept({ path }))
  return swept.length === 0
    ? { problem: `no reader takes any of the ${paths.length} tracked files` }
    : { paths: swept }
}

// The one file `--path` names: { paths }, or { problem } when it names none,
// or one no reader takes.
const givenPath = ({ value }) => {
  if (value === undefined) return { problem: `${PATH_FLAG} names no file` }
  const path = value.replaceAll('\\', '/')
  return isSwept({ path })
    ? { paths: [path] }
    : { problem: `no reader takes ${path}` }
}

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const at = argv.indexOf(PATH_FLAG)
  const { paths, problem } =
    at === -1
      ? trackedPaths({ root: REPO_ROOT })
      : givenPath({ value: argv[at + 1] })
  if (problem !== undefined) {
    console.error(`${gate.id}: FAIL — ${problem}.`)
    process.exitCode = 1
    return
  }
  const files = paths.map((path) => ({
    path,
    text: readFileSync(isAbsolute(path) ? path : join(REPO_ROOT, path), 'utf8')
  }))
  reportGate({
    context: { files },
    denominator: `${files.length} tracked file(s)`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
