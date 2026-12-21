#!/usr/bin/env node
// ---------------------------------------------------------------------------
// approvals — the records of the owner's approval of an SDD change, read
// from the open changes of one checkout: which records grant, which grant
// nothing and why, which files no record can cover, and whether a rule
// file is covered under every checkout that holds it. The disk is
// synthetic (approvals.fixtures.mjs).
//
// Usage:
//   node --test scripts/agent-harness/write-guard/approvals.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  approvalsOf,
  coverageOf,
  lockedRuleFor,
  readRecord
} from './approvals.mjs'
import {
  CHANGE,
  changeFiles,
  hostWith,
  LOCKED_POLICY,
  OTHER_CHANGE,
  recordText,
  ROOT,
  SIBLING
} from './approvals.fixtures.mjs'

const POLICY = LOCKED_POLICY

const read = ({ files, root = ROOT }) =>
  approvalsOf({ host: hostWith({ files }), policy: POLICY, root })

const problemOf = ({ ruleFiles, overrides }) =>
  readRecord({
    change: CHANGE,
    policy: POLICY,
    text: recordText({ overrides, ruleFiles })
  }).problem

const where = ({ relative, roots = [ROOT] }) => ({
  kind: 'repo',
  path: `${roots[0]}/${relative}`,
  relative,
  root: roots[0],
  roots: roots.map((root) => ({ relative, root }))
})

// -- reading the records of a checkout ---------------------------------------
test('a well-formed record of an open change grants what it lists', () => {
  assert.deepEqual(read({ files: changeFiles() }), [
    {
      change: CHANGE,
      grants: ['eslint.config.mjs'],
      path: `openspec/changes/${CHANGE}/approval.json`
    }
  ])
})

test('an approval whose proposal is not open grants nothing', () => {
  const [found] = read({
    files: changeFiles({ status: 'archived — 2026-12-05' })
  })
  assert.equal(found.grants, undefined)
  assert.match(found.problem, /not open/)
})

test('a change with no proposal grants nothing', () => {
  const [found] = read({
    files: {
      [`${ROOT}/openspec/changes/${CHANGE}/approval.json`]: recordText()
    }
  })
  assert.match(found.problem, /proposal\.md/)
})

test('an archived change is not read', () => {
  assert.deepEqual(
    read({ files: changeFiles({ folder: `archive/${CHANGE}` }) }),
    []
  )
})

test('a change with no record is not listed', () => {
  assert.deepEqual(read({ files: changeFiles({ record: null }) }), [])
})

test('a host that cannot list folders or read files grants nothing', () => {
  const { listFolders, readText, ...bare } = hostWith({
    files: changeFiles()
  })
  assert.equal(typeof listFolders, 'function')
  assert.equal(typeof readText, 'function')
  assert.deepEqual(approvalsOf({ host: bare, policy: POLICY, root: ROOT }), [])
})

test('the approvals of a checkout are read once per call', () => {
  const host = hostWith({ files: changeFiles() })
  const reads = { count: 0 }
  const counted = {
    ...host,
    cache: new Map(),
    readText: ({ ...input }) => {
      reads.count += 1
      return host.readText(input)
    }
  }
  approvalsOf({ host: counted, policy: POLICY, root: ROOT })
  const first = reads.count
  approvalsOf({ host: counted, policy: POLICY, root: ROOT })
  assert.ok(first > 0)
  assert.equal(reads.count, first)
})

// -- a record that grants nothing -------------------------------------------------
test('a record that is not JSON grants nothing and says why', () => {
  const [found] = read({ files: changeFiles({ record: '{ "change": ' }) })
  assert.equal(found.grants, undefined)
  assert.equal(found.path, `openspec/changes/${CHANGE}/approval.json`)
  assert.match(found.problem, /not JSON/)
})

test('a record whose change names another folder grants nothing', () => {
  const [found] = read({
    files: changeFiles({ record: recordText({ change: OTHER_CHANGE }) })
  })
  assert.match(
    found.problem,
    new RegExp(`${OTHER_CHANGE}.*${CHANGE}`, 'u')
  )
})

test('a record with an unknown key grants nothing', () => {
  const problem = readRecord({
    change: CHANGE,
    policy: POLICY,
    text: JSON.stringify({
      approvedBy: 'the owner',
      change: CHANGE,
      date: '2026-12-05',
      rulefiles: ['eslint.config.mjs'],
      words: 'Yes'
    })
  }).problem
  assert.match(problem, /rulefiles/)
})

test('a record may carry a $comment', () => {
  assert.deepEqual(
    readRecord({
      change: CHANGE,
      policy: POLICY,
      text: recordText({ overrides: { $comment: 'why' } })
    }),
    { grants: ['eslint.config.mjs'] }
  )
})

;[
  ['a missing key', { words: undefined }, /words/],
  ['an empty approvedBy', { approvedBy: ' ' }, /approvedBy/],
  ['an empty words', { words: '' }, /words/],
  ['a date that is no day', { date: '2026-02-30' }, /date/],
  ['a date in another shape', { date: '05/12/2026' }, /date/],
  ['an empty ruleFiles', { ruleFiles: [] }, /ruleFiles/],
  ['a ruleFiles that is no list', { ruleFiles: 'knip.json' }, /ruleFiles/],
  ['a record that is no object', null, /object/]
].forEach(([name, overrides, pattern]) => {
  test(`a record with ${name} grants nothing`, () => {
    const text = overrides === null ? '[]' : recordText({ overrides })
    const { grants, problem } = readRecord({
      change: CHANGE,
      policy: POLICY,
      text
    })
    assert.equal(grants, undefined)
    assert.match(problem, pattern)
  })
})

test('a ruleFiles entry with a wildcard in its first segment makes the record grant nothing', () => {
  ;['**/*.mjs', '*.json', 'eslint*/**'].forEach((entry) => {
    assert.match(
      problemOf({ ruleFiles: ['knip.json', entry] }),
      /first segment/,
      entry
    )
  })
})

test('a ruleFiles entry that climbs or leaves the checkout makes the record grant nothing', () => {
  ;[
    '../other/AGENTS.md',
    'docs/../AGENTS.md',
    './AGENTS.md',
    '/AGENTS.md',
    'C:/work/repo/AGENTS.md',
    '~/.claude/settings.json',
    'eslint-local-rules\\a.mjs',
    'eslint-local-rules//a.mjs',
    ' knip.json',
    ''
  ].forEach((entry) => {
    assert.notEqual(
      problemOf({ ruleFiles: [entry] }),
      undefined,
      JSON.stringify(entry)
    )
  })
})

test('a ruleFiles glob that reaches a file no approval covers makes the record grant nothing', () => {
  ;[
    ['.agents/**', '.agents/hooks.json'],
    ['.agents/contracts/**', '.agents/contracts/write-guard.json'],
    ['.claude/*.json', '.claude/settings*.json'],
    ['scripts/agent-harness/write-guard/decide.mjs', 'write-guard/**'],
    ['openspec/**', 'approval.json'],
    ['openspec/changes/2026-12-05-lint/approval.json', 'approval.json'],
    ['src/.git/config', '.git']
  ].forEach(([entry, reached]) => {
    const problem = problemOf({ ruleFiles: [entry] })
    assert.ok(problem?.includes(reached), `${entry}: ${problem}`)
  })
})

test('a ruleFiles glob that could match a file no approval covers under any expansion makes the record grant nothing', () => {
  ;[
    ['.claude/settings.*', '.claude/settings*.json'],
    ['.agents/contracts/write-*', '.agents/contracts/write-guard.json'],
    ['scripts/agent-harness/*/policy.mjs', 'write-guard/**'],
    ['openspec/changes/*/approval.json', 'approval.json']
  ].forEach(([entry, reached]) => {
    const problem = problemOf({ ruleFiles: [entry] })
    assert.ok(problem?.includes(reached), `${entry}: ${problem}`)
  })
  assert.equal(
    problemOf({ ruleFiles: ['.claude/skills/*/SKILL.md'] }),
    undefined
  )
})

test('a narrow glob and an exact path both grant', () => {
  assert.deepEqual(
    readRecord({
      change: CHANGE,
      policy: POLICY,
      text: recordText({
        ruleFiles: ['eslint-local-rules/**', '.claude/skills/sdd/SKILL.md']
      })
    }),
    { grants: ['eslint-local-rules/**', '.claude/skills/sdd/SKILL.md'] }
  )
})

// -- what no approval covers -----------------------------------------------------
test('the files no approval covers: a locked entry, an approval record and a .git', () => {
  ;[
    '.agents/hooks.json',
    '.claude/settings.local.json',
    'scripts/agent-harness/write-guard/decide.mjs',
    'openspec/changes/2026-12-05-lint/approval.json',
    'openspec/changes/archive/2026-12-05-lint/approval.json',
    'src/.git/config',
    '.git'
  ].forEach((relative) => {
    assert.notEqual(
      lockedRuleFor({ policy: POLICY, relative }),
      undefined,
      relative
    )
  })
  assert.equal(
    lockedRuleFor({ policy: POLICY, relative: 'eslint.config.mjs' }),
    undefined
  )
})

test('a locked entry stays locked whatever entry order the policy has', () => {
  const reordered = {
    ruleFiles: [
      { glob: '.agents/contracts/**', what: 'a contract' },
      {
        approvable: false,
        glob: '.agents/contracts/write-guard.json',
        what: "the write guard's policy"
      }
    ]
  }
  assert.equal(
    lockedRuleFor({
      policy: reordered,
      relative: '.agents/contracts/write-guard.json'
    })?.glob,
    '.agents/contracts/write-guard.json'
  )
})

// -- coverage --------------------------------------------------------------------
test('two open approvals each grant only the files they list', () => {
  const host = hostWith({
    files: {
      ...changeFiles(),
      ...changeFiles({
        change: OTHER_CHANGE,
        record: recordText({
          change: OTHER_CHANGE,
          ruleFiles: ['knip.json']
        })
      })
    }
  })
  const covered = ({ relative }) =>
    coverageOf({ host, policy: POLICY, where: where({ relative }) }).covered
  assert.equal(covered({ relative: 'eslint.config.mjs' }), true)
  assert.equal(covered({ relative: 'knip.json' }), true)
  assert.equal(covered({ relative: 'AGENTS.md' }), false)
})

test('a malformed approval leaves a valid one beside it granting', () => {
  const host = hostWith({
    files: {
      ...changeFiles(),
      ...changeFiles({ change: OTHER_CHANGE, record: 'not json' })
    }
  })
  assert.equal(
    coverageOf({
      host,
      policy: POLICY,
      where: where({ relative: 'eslint.config.mjs' })
    }).covered,
    true
  )
})

test('an uncovered rule file names the checkout, the open approvals and the broken ones', () => {
  const host = hostWith({
    files: {
      ...changeFiles(),
      ...changeFiles({ change: OTHER_CHANGE, record: 'not json' })
    }
  })
  const found = coverageOf({
    host,
    policy: POLICY,
    where: where({ relative: 'AGENTS.md' })
  })
  assert.equal(found.covered, false)
  const [miss] = found.misses
  assert.equal(miss.root, ROOT)
  assert.equal(miss.relative, 'AGENTS.md')
  assert.deepEqual(
    miss.approvals.map(({ change, grants }) => [
      change,
      grants !== undefined
    ]),
    [
      [OTHER_CHANGE, false],
      [CHANGE, true]
    ]
  )
})

test('coverage needs an approval in every checkout under which the file is a rule', () => {
  const both = { relative: 'eslint.config.mjs', roots: [SIBLING, ROOT] }
  const one = coverageOf({
    host: hostWith({ files: changeFiles() }),
    policy: POLICY,
    where: where(both)
  })
  assert.equal(one.covered, false)
  assert.deepEqual(
    one.misses.map(({ root }) => root),
    [SIBLING]
  )
  const each = coverageOf({
    host: hostWith({
      files: { ...changeFiles(), ...changeFiles({ root: SIBLING }) }
    }),
    policy: POLICY,
    where: where(both)
  })
  assert.equal(each.covered, true)
})

test('a checkout under which the file is no rule needs no approval', () => {
  const found = coverageOf({
    host: hostWith({ files: changeFiles() }),
    policy: POLICY,
    where: {
      kind: 'repo',
      path: `${ROOT}/eslint.config.mjs`,
      relative: 'eslint.config.mjs',
      root: ROOT,
      roots: [
        { relative: 'eslint.config.mjs', root: ROOT },
        { relative: 'repo/eslint.config.mjs', root: 'c:/work' }
      ]
    }
  })
  assert.equal(found.covered, true)
})

test('a folder written whole is never covered', () => {
  const found = coverageOf({
    folder: true,
    host: hostWith({
      files: changeFiles({
        record: recordText({ ruleFiles: ['eslint-local-rules/**'] })
      })
    }),
    policy: POLICY,
    where: where({ relative: 'eslint-local-rules' })
  })
  assert.equal(found.covered, false)
  assert.equal(found.locked.folder, true)
})

test('a locked file is never covered, even when a record lists it', () => {
  const found = coverageOf({
    host: hostWith({
      files: changeFiles({
        record: recordText({ ruleFiles: ['.agents/hooks.json'] })
      })
    }),
    policy: POLICY,
    where: where({ relative: '.agents/hooks.json' })
  })
  assert.equal(found.covered, false)
  assert.equal(found.locked.glob, '.agents/hooks.json')
})

test('a user-level file is never covered', () => {
  const found = coverageOf({
    host: hostWith({ files: changeFiles() }),
    policy: POLICY,
    where: {
      homeRelative: '.claude/settings.json',
      kind: 'outside',
      path: 'c:/users/me/.claude/settings.json'
    }
  })
  assert.equal(found.covered, false)
  assert.equal(found.locked.home, true)
})
