#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-no-force — the sweep of the LAW "A check is never forced or skipped"
// (AGENTS.md; harness/lint-rules LINT-11) over every tracked file: shell
// scripts and git hooks, PowerShell scripts, CI workflows, JSON configs, the
// shell fences of the docs, and JavaScript and TypeScript source. The no-force
// hook refuses an agent's own command; this refuses the same force written
// down in a file. A registered exception of AGENTS.md passes only in the files
// its glob names. A sweep that has nothing to read fails: a git that fails or
// lists nothing, and a --path no reader takes. Every tracked file is of a kind
// a reader takes or of one NOT_READ lists with its reason; a file of neither
// fails, so a language added later is classified the day it lands.
//
// Run: pnpm verify:no-force, or pnpm verify:no-force --path <file> for one
// file.
// ---------------------------------------------------------------------------

import { spawnSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'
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
import { isSwept, kindOf, sweepFile } from './verify-no-force.detect.mjs'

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

const textAmong = ({ files }) => {
  const texts = new Map(files.map(({ path, text }) => [path, text]))
  return ({ path }) => texts.get(path) ?? null
}

const isFile = ({ path }) =>
  statSync(path, { throwIfNoEntry: false })?.isFile() ?? false

const textOnDisk = ({ path }) => {
  const absolute = join(REPO_ROOT, path)
  return isFile({ path: absolute }) ? readFileSync(absolute, 'utf8') : null
}

export const gate = defineGate({
  claims:
    'no tracked file forces or skips a check: no shell script, git hook, ' +
    'PowerShell script, CI workflow step, JSON config command, command of ' +
    'the SDD config, shell fence ' +
    'of a doc, or JavaScript and TypeScript process call passes a force or ' +
    'skip option the no-force hook refuses, no workflow continues on error, ' +
    'no call gets `force: true`, no test is skipped or left todo, each ' +
    'value read in the call or in the constant it takes it from, and no ' +
    'comment holds an inline lint, TypeScript, formatter or coverage ' +
    'directive; a command the hook cannot read and a JSON file that does ' +
    'not parse fail; a file of a kind the sweep neither reads nor lists ' +
    'as not read, with its reason, fails; the registered exceptions of ' +
    'AGENTS.md pass in their own files only.',
  id: 'verify-no-force',
  notCovered:
    'a value only the run knows, which is read as a plain word: a ' +
    'parameter, a `let`, what a function returns, a member of an enum, and ' +
    'an array or an object a later line changes; a process started through ' +
    'another name for its call or by a function of ours that takes the ' +
    'command; a test skipped at run time through its context ' +
    '(`t.skip()`); a ' +
    'force in a file of a kind listed as not read that could still hold ' +
    'one: a TOML or YAML file it lists by path, SQL that starts a ' +
    'program, a script in an SVG or an HTML page, and a `HUSKY=0` ' +
    'written in an `.env.example`; a line of the SDD config its YAML ' +
    'reader cannot read; whether a reason of that list is true, which ' +
    'review reads; and, as the hook, a force only the first of which a ' +
    'command reports until it is fixed.',
  // `readText` answers the text of a file a constant is kept in, or null; the
  // swept files answer for themselves when none is given.
  run: ({ files, readText = textAmong({ files }) }) =>
    files.flatMap(({ path, text }) =>
      sweepFile({ path, readText, text })
        .filter((finding) => !isRegistered({ finding, path }))
        .map(({ detail, fix, line }) => `${path}:${line} — ${detail}: ${fix}`)
    )
})

// The tracked files of `root`, every kind: { paths }, or { problem } when git
// fails, lists none, or lists none a reader takes. A sweep over nothing finds
// nothing, which is no pass.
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
  return paths.some((path) => isSwept({ path }))
    ? { paths }
    : { problem: `no reader takes any of the ${paths.length} tracked files` }
}

// A path as the sweep classifies it: relative to the repository, with `/`,
// when it lies inside it, whatever slashes or drive-letter case it was
// written with; any other path as written, with `/`. The kinds and the
// registered exceptions are relative, and an agent's tools hand absolute
// paths.
const repositoryPath = ({ value }) => {
  const inside = relative(REPO_ROOT, resolve(value))
  return inside !== '' && !inside.startsWith('..') && !isAbsolute(inside)
    ? inside.replaceAll('\\', '/')
    : value.replaceAll('\\', '/')
}

// The one file `--path` names: { paths }, or { problem } when it names none,
// or one of a kind the sweep lists as not read. A file of no kind is swept,
// and fails with the gate's own finding.
const givenPath = ({ value }) => {
  if (value === undefined) return { problem: `${PATH_FLAG} names no file` }
  const path = repositoryPath({ value })
  const { kind, read, why } = kindOf({ path })
  return kind !== undefined && read === undefined
    ? { problem: `the sweep does not read ${path}: ${why}` }
    : { paths: [path] }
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
  // A file no reader takes is never opened: it may be binary, or not there.
  const files = paths.map((path) => ({
    path,
    text: isSwept({ path })
      ? readFileSync(isAbsolute(path) ? path : join(REPO_ROOT, path), 'utf8')
      : ''
  }))
  reportGate({
    context: { files, readText: textOnDisk },
    denominator: `${files.length} tracked file(s)`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
