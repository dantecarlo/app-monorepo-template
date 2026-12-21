#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Tests for report-doc-drift (DOCDRIFT-01 to DOCDRIFT-04). The detector is
// driven from synthetic measurements; measureDocDrift and the report run
// against throwaway git repositories in the OS temp directory, so a
// committed change, an uncommitted one, an untracked file, an unknown commit
// and a diff against a ref are each seen through real git.
//
// Usage:
//   node --test scripts/report-doc-drift.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  collectDocDrift,
  DRIFT_KIND,
  inDocScope,
  readDocAnchor
} from './doc-drift.detect.mjs'
import { gitFreeEnv } from './git-free-env.mjs'
import { measureDocDrift } from './report-doc-drift.mjs'

const UNKNOWN_SHA = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef'
const REPORT = join(
  dirname(fileURLToPath(import.meta.url)),
  'report-doc-drift.mjs'
)

const docText = ({ governs = '`src/`', sha, title = 'unit' }) =>
  [
    `# ${title}`,
    '',
    `> **Governs:** ${governs}`,
    `> **Verified against the code:** 2026-12-03 at \`${sha}\``,
    ''
  ].join('\n')

const measurement = ({ ...overrides } = {}) => ({
  changed: [],
  commitKnown: true,
  governed: ['src/'],
  missing: [],
  path: 'docs/unit.md',
  sha: 'abc1234',
  ...overrides
})

// A repository of its own, its git run with a fixed author.
const withRepository = ({ use }) => {
  const root = mkdtempSync(join(tmpdir(), 'report-doc-drift-'))
  try {
    const run = ({ args }) =>
      execFileSync(
        'git',
        [
          '-c',
          'user.email=test@example.invalid',
          '-c',
          'user.name=test',
          ...args
        ],
        { cwd: root, encoding: 'utf8', env: gitFreeEnv() }
      ).trim()
    const write = ({ path, text }) => {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), text)
    }
    const report = ({ args = [] } = {}) =>
      spawnSync(process.execPath, [REPORT, '--root', root, ...args], {
        encoding: 'utf8',
        env: gitFreeEnv()
      })
    run({ args: ['init', '-q', '-b', 'main'] })
    return use({ report, root, run, write })
  } finally {
    rmSync(root, { recursive: true })
  }
}

// A repository with a base commit holding `fresh/a.ts` and `changed/a.ts`
// and the docs of both, verified at the base.
const withBase = ({ use }) =>
  withRepository({
    use: ({ report, root, run, write }) => {
      write({ path: 'fresh/a.ts', text: 'export const a = 1\n' })
      write({ path: 'changed/a.ts', text: 'export const a = 1\n' })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'base'] })
      const base = run({ args: ['rev-parse', 'HEAD'] })
      write({
        path: 'docs/fresh.md',
        text: docText({ governs: '`fresh/`', sha: base })
      })
      write({
        path: 'docs/changed.md',
        text: docText({ governs: '`changed/`', sha: base })
      })
      return use({ base, report, root, run, write })
    }
  })

test('the anchor of a doc reads every governed path and the verified commit', () => {
  const anchor = readDocAnchor({
    text: docText({ governs: '`src/a/`, `src/b.ts`', sha: 'abc1234' })
  })
  assert.deepEqual(anchor, {
    governed: ['src/a/', 'src/b.ts'],
    sha: 'abc1234'
  })
  const twoLines = readDocAnchor({
    text: [
      '# unit',
      '',
      '> **Governs:** `src/a/`',
      '> **Governs:** `src/vendor.ts`',
      '> **Verified against the code:** 2026-12-03 at `abc1234`'
    ].join('\n')
  })
  assert.deepEqual(twoLines.governed, ['src/a/', 'src/vendor.ts'])
})

test('a doc in scope with no anchor cannot be measured', () => {
  const [finding] = collectDocDrift({
    measured: [measurement({ governed: [], sha: null })]
  })
  assert.equal(finding.kind, DRIFT_KIND.noAnchor)
  withBase({
    use: ({ report, write }) => {
      write({ path: 'docs/bare.md', text: '# bare\n' })
      const result = report()
      assert.equal(result.status, 1, result.stdout)
      assert.match(result.stdout, /docs\/bare\.md: no "Verified/u)
    }
  })
})

test('audits, decisions and the screen map template are outside the scope', () => {
  assert.equal(inDocScope({ path: 'docs/harness.md' }), true)
  assert.equal(inDocScope({ path: 'docs/architecture/web.md' }), true)
  assert.equal(inDocScope({ path: 'docs/audits/2026-11-04-x.md' }), false)
  assert.equal(inDocScope({ path: 'docs/decisions/0001-x.md' }), false)
  assert.equal(
    inDocScope({ path: 'docs/maps/screen-map.template.md' }),
    false
  )
  assert.equal(inDocScope({ path: 'README.md' }), false)
  withBase({
    use: ({ root, write }) => {
      write({ path: 'docs/audits/a.md', text: '# a\n' })
      write({ path: 'docs/decisions/0001-d.md', text: '# d\n' })
      write({ path: 'docs/maps/screen-map.template.md', text: '# t\n' })
      assert.deepEqual(
        measureDocDrift({ root }).map(({ path }) => path),
        ['docs/changed.md', 'docs/fresh.md']
      )
    }
  })
})

test('a doc whose governed files match its commit is not reported', () => {
  assert.deepEqual(collectDocDrift({ measured: [measurement()] }), [])
})

test('a doc with a governed file changed since its commit is behind', () => {
  const [finding] = collectDocDrift({
    measured: [measurement({ changed: ['src/a.ts'] })]
  })
  assert.equal(finding.kind, DRIFT_KIND.stale)
  assert.deepEqual(finding.changed, ['src/a.ts'])
})

test('a doc verified at a commit the repository lacks is reported', () => {
  const [finding] = collectDocDrift({
    measured: [measurement({ commitKnown: false })]
  })
  assert.equal(finding.kind, DRIFT_KIND.unknownCommit)
  withBase({
    use: ({ report, write }) => {
      write({
        path: 'docs/unknown.md',
        text: docText({ governs: '`fresh/`', sha: UNKNOWN_SHA })
      })
      const result = report()
      assert.equal(result.status, 1, result.stdout)
      assert.match(
        result.stdout,
        /docs\/unknown\.md: verified at deadbeef/u
      )
    }
  })
})

test('a governed path that does not exist is reported beside the drift', () => {
  const kinds = collectDocDrift({
    measured: [measurement({ changed: ['src/a.ts'], missing: ['lib/'] })]
  }).map(({ kind }) => kind)
  assert.deepEqual(kinds, [DRIFT_KIND.missingPath, DRIFT_KIND.stale])
})

test('measureDocDrift sees committed, uncommitted and untracked change through git', () => {
  withBase({
    use: ({ root, run, write }) => {
      write({ path: 'changed/a.ts', text: 'export const a = 2\n' })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'change changed/a.ts'] })
      write({ path: 'fresh/b.ts', text: 'export const b = 1\n' })
      const by = Object.fromEntries(
        measureDocDrift({ root }).map((m) => [m.path, m])
      )
      assert.deepEqual(by['docs/changed.md'].changed, ['changed/a.ts'])
      assert.deepEqual(by['docs/fresh.md'].changed, ['fresh/b.ts'])
      write({ path: 'fresh/b.ts', text: 'export const b = 1\n' })
      write({ path: 'changed/a.ts', text: 'export const a = 3\n' })
      assert.deepEqual(
        measureDocDrift({ root }).find(
          ({ path }) => path === 'docs/changed.md'
        ).changed,
        ['changed/a.ts']
      )
    }
  })
})

test('the report lists each doc behind and exits 1', () => {
  withBase({
    use: ({ report, run, write }) => {
      const clean = report()
      assert.equal(clean.status, 0, clean.stdout)
      write({ path: 'changed/a.ts', text: 'export const a = 2\n' })
      write({ path: 'fresh/b.ts', text: 'export const b = 1\n' })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'change both'] })
      const result = report()
      assert.equal(result.status, 1, result.stdout)
      const warned = result.stdout
        .split(/\r?\n/u)
        .filter((line) => line.includes('WARN'))
      assert.equal(warned.length, 2)
      assert.ok(
        warned.some((line) => line.includes('docs/changed.md: 1 file(s)'))
      )
      assert.match(result.stdout, /2 of 2 doc\(s\) behind their code/u)
    }
  })
})

// A project made from the template: its identity is not the template's.
const TEMPLATE = {
  packageScope: '@app',
  product: 'app-monorepo-template',
  repository: 'dantecarlo/app-monorepo-template'
}
const PROJECT = {
  packageScope: '@acme',
  product: 'acme',
  repository: 'acme'
}
const configWith = ({ identity }) =>
  `${JSON.stringify({ identity }, null, 2)}\n`

test('a project with fresh history passes right after init, and fails a real drift after its birth commit', () => {
  withRepository({
    use: ({ report, run, write }) => {
      write({ path: 'core/a.ts', text: "import { x } from '@app/core'\n" })
      write({
        path: '.agents/harness.config.json',
        text: configWith({ identity: TEMPLATE })
      })
      write({
        path: 'docs/unit.md',
        text: docText({ governs: '`core/`', sha: UNKNOWN_SHA })
      })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'template'] })
      write({
        path: '.agents/harness.config.json',
        text: configWith({ identity: PROJECT })
      })
      write({
        path: 'core/a.ts',
        text: "import { x } from '@acme/core'\n"
      })
      const unborn = report()
      assert.equal(unborn.status, 0, unborn.stdout)
      assert.match(unborn.stdout, /not committed yet/u)
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'chore: init acme'] })
      const born = report()
      assert.equal(born.status, 0, born.stdout)
      write({ path: 'core/b.ts', text: 'export const drift = 1\n' })
      const drifted = report()
      assert.equal(drifted.status, 1, drifted.stdout)
      assert.match(
        drifted.stdout,
        /WARN docs\/unit\.md: 1 file\(s\) under its governed paths changed since [0-9a-f]+, e\.g\. core\/b\.ts/u
      )
    }
  })
})

// A branch cut from main whose diff touches `changed/` only, while the doc of
// `fresh/` is behind through a change already on main.
const withBranch = ({ use }) =>
  withBase({
    use: ({ report, run, write, ...rest }) => {
      write({ path: 'fresh/b.ts', text: 'export const b = 1\n' })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'main moves fresh/'] })
      run({ args: ['checkout', '-q', '-b', 'ticket'] })
      write({ path: 'changed/a.ts', text: 'export const a = 2\n' })
      run({ args: ['add', '-A'] })
      run({ args: ['commit', '-q', '-m', 'ticket moves changed/'] })
      return use({ report, run, write, ...rest })
    }
  })

test('touched-by lists the docs behind that the diff reaches', () => {
  withBranch({
    use: ({ report }) => {
      const result = report({ args: ['--touched-by', 'main'] })
      assert.equal(result.status, 1, result.stdout)
      assert.match(result.stdout, /docs\/changed\.md/u)
      assert.doesNotMatch(result.stdout, /docs\/fresh\.md/u)
    }
  })
})

test('touched-by leaves out a doc behind that the diff does not reach', () => {
  withBranch({
    use: ({ report, run, write }) => {
      write({
        path: 'docs/changed.md',
        text: docText({
          governs: '`changed/`',
          sha: run({ args: ['rev-parse', 'HEAD'] })
        })
      })
      const result = report({ args: ['--touched-by', 'main'] })
      assert.equal(result.status, 0, result.stdout)
      assert.doesNotMatch(result.stdout, /WARN/u)
      assert.equal(
        report().status,
        1,
        'the whole report still lists fresh/'
      )
    }
  })
})
