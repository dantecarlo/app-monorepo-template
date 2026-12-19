#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Tests for verify-doc-paths (DOCDRIFT-07). The detector is driven from
// synthetic documents and a synthetic tree; the check itself runs as a
// process over scratch repositories and over this repository.
//
// Usage:
//   node --test scripts/verify-doc-paths.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  docPathFindings,
  inPathScope,
  readCitations
} from './doc-paths.detect.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import { gitFreeEnv } from './git-free-env.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const CHECK = join(HERE, 'verify-doc-paths.mjs')
const tenLines = `${Array.from({ length: 10 }, (_, i) => `line ${i}`).join('\n')}\n`

// A tree of one script of ten lines and one folder.
const tree = {
  directories: new Set(['scripts', 'docs']),
  files: new Set(['scripts/a.mjs']),
  read: () => tenLines,
  roots: new Set(['scripts', 'docs']),
  childrenOf: () => []
}

const judge = ({ text, path = 'docs/x.md' }) =>
  docPathFindings({ docs: [{ path, text }], tree: tree })

test('a cited path that does not exist is refused', () => {
  const findings = judge({ text: 'intro\nsee `scripts/gone.mjs` here\n' })
  assert.equal(findings.length, 1)
  assert.equal(findings[0].path, 'docs/x.md')
  assert.equal(findings[0].line, 2)
  assert.match(findings[0].detail, /scripts\/gone\.mjs.*does not exist/u)
  assert.deepEqual(judge({ text: '`scripts/a.mjs` and `scripts/`\n' }), [])
})

test('a cited line past the end of the file is refused', () => {
  const [finding] = judge({ text: '`scripts/a.mjs:900`\n' })
  assert.match(finding.detail, /scripts\/a\.mjs:900.*10 line/u)
  assert.deepEqual(
    judge({ text: '`scripts/a.mjs:10` `scripts/a.mjs:2-9`\n' }),
    []
  )
  assert.equal(judge({ text: '`scripts/a.mjs:2-11`\n' }).length, 1)
  assert.equal(judge({ text: '`scripts/a.mjs:0`\n' }).length, 1)
})

test('a cited range whose end precedes its start is refused', () => {
  const [finding] = judge({ text: '`scripts/a.mjs:8-3`\n' })
  assert.match(finding.detail, /scripts\/a\.mjs:8-3.*range/u)
})

test('placeholders, globs, app-relative paths and fenced examples are not read', () => {
  const text = [
    '`scripts/<name>.mjs` `scripts/*.mjs` `scripts/{a,b}.mjs` `scripts/$X`',
    '`src/components/ui/` `pnpm validate` `scripts/not here.mjs`',
    '```',
    '`scripts/in-a-fence.mjs`',
    '```',
    '~~~md',
    'scripts/in-a-tilde-fence.mjs `scripts/also.mjs`',
    '~~~'
  ].join('\n')
  assert.deepEqual(
    readCitations({ text, roots: new Set(['scripts']) }).map(
      ({ token }) => token
    ),
    []
  )
  assert.deepEqual(judge({ text }), [])
})

test('audits, ADRs and archived changes are not read', () => {
  const text = '`scripts/gone.mjs`\n'
  ;[
    'docs/audits/2026-11-04-x.md',
    'docs/decisions/0004-x.md',
    'openspec/changes/archive/2026-12-02-x/proposal.md',
    'openspec/changes/2026-12-03-x/proposal.md',
    'docs/maps/notes.txt'
  ].forEach((path) => assert.equal(inPathScope({ path }), false, path))
  ;[
    'docs/harness.md',
    'docs/architecture/web.md',
    'AGENTS.md',
    'README.md',
    '.claude/skills/sdd/SKILL.md',
    'openspec/specs/harness/mcp/spec.md'
  ].forEach((path) => assert.equal(inPathScope({ path }), true, path))
  assert.equal(inPathScope({ path: '.claude/skills/sdd/other.md' }), false)
  assert.equal(judge({ path: 'docs/x.md', text }).length, 1)
})

test("a living spec's evidence is read like a doc", () => {
  const [finding] = judge({
    path: 'openspec/specs/harness/mcp/spec.md',
    text: '**Evidence:** `scripts/a.mjs:3`, `scripts/gone.mjs:3`\n'
  })
  assert.equal(finding.path, 'openspec/specs/harness/mcp/spec.md')
  assert.match(finding.detail, /scripts\/gone\.mjs:3/u)
})

const git = ({ root, args }) =>
  execFileSync('git', ['-C', root, ...args], {
    env: gitFreeEnv(),
    stdio: 'ignore'
  })

const runCheck = ({ root }) =>
  spawnSync(process.execPath, [CHECK, '--root', root], {
    encoding: 'utf8',
    env: gitFreeEnv()
  })

test('the check run over a tree that cites a missing path exits 1 and names it', () => {
  withScratchTree({
    files: {
      'docs/x.md': 'see `scripts/gone.mjs` and `scripts/a.mjs:2`\n',
      'scripts/a.mjs': tenLines
    },
    origin: 'https://example.invalid/x.git',
    prefix: 'verify-doc-paths-',
    use: ({ root }) => {
      git({ args: ['add', '-A'], root })
      const result = runCheck({ root })
      assert.equal(result.status, 1, result.stdout + result.stderr)
      assert.match(result.stderr, /docs\/x\.md:1.*scripts\/gone\.mjs/u)
      assert.doesNotMatch(result.stderr, /scripts\/a\.mjs:2/u)
    }
  })
})

test("a skill's own relative path resolves from its folder", () => {
  const skill = '.claude/skills/own/SKILL.md'
  const tree = {
    directories: new Set([
      'scripts',
      '.claude',
      '.claude/skills',
      '.claude/skills/own',
      '.claude/skills/own/scripts'
    ]),
    files: new Set([
      'scripts/a.mjs',
      '.claude/skills/own/scripts/bin.mjs',
      '.claude/skills/own/refs.md'
    ]),
    read: () => tenLines,
    childrenOf: ({ directory }) =>
      directory === '.claude/skills/own' ? ['scripts', 'refs.md'] : [],
    roots: new Set(['scripts', '.claude'])
  }
  const judged = ({ text }) =>
    docPathFindings({ docs: [{ path: skill, text }], tree })
  assert.deepEqual(
    judged({
      text: '`scripts/bin.mjs:4` `refs.md` `scripts/a.mjs` `scripts/`\n'
    }),
    []
  )
  assert.equal(judged({ text: '`scripts/bin.mjs:40`\n' }).length, 1)
  assert.equal(
    docPathFindings({
      docs: [{ path: 'docs/x.md', text: '`scripts/bin.mjs` `refs.md`\n' }],
      tree
    }).length,
    1
  )
})

test('a skill path that resolves from neither the root nor its folder is refused', () => {
  const [finding] = docPathFindings({
    docs: [
      {
        path: '.claude/skills/own/SKILL.md',
        text: 'upstream had `scripts/check-update.mjs`\n'
      }
    ],
    tree: {
      ...tree,
      childrenOf: () => [],
      directories: new Set(['scripts', '.claude/skills/own']),
      roots: new Set(['scripts', '.claude'])
    }
  })
  assert.match(
    finding.detail,
    /scripts\/check-update\.mjs.*does not exist/u
  )
})

test('the check exits 0 over the repository and states what it read', () => {
  const result = spawnSync(process.execPath, [CHECK], {
    encoding: 'utf8',
    env: gitFreeEnv()
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(
    result.stdout,
    /^verify-doc-paths: PASS — read \d+ doc\(s\)/u
  )
  assert.match(result.stdout, /NOT covered/u)
})
