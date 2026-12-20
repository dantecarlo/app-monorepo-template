// ---------------------------------------------------------------------------
// Companion of verify-no-force (harness/lint-rules LINT-11). The cases drive
// the gate with synthetic files; the checks hold its exceptions to AGENTS.md,
// run it over this repository and on one file with --path.
//
// Run: pnpm verify:no-force:test
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { registerCases, runCases } from './gate/cases.mjs'
import { blindGate } from './gate/gate.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import {
  REGISTERED_EXCEPTIONS,
  REPO_ROOT,
  SWEEP_FIX
} from './verify-no-force.constant.mjs'
import { gate } from './verify-no-force.mjs'

const files = ({ list }) => ({ files: list })

export const cases = [
  {
    context: () => files({
      list: [
        {
          path: '.github/workflows/ci.yml',
          text: [
            'jobs:',
            '  test:',
            '    steps:',
            '      - run: pnpm test',
            '        continue-on-error: true'
          ].join('\n')
        },
        {
          path: 'package.json',
          text: JSON.stringify({ scripts: { ship: 'git push --force' } })
        },
        { path: 'scripts/check.sh', text: 'pnpm lint || true\n' }
      ]
    }),
    expected: 3,
    name: 'a workflow, a package script and a shell script are read'
  },
  {
    context: () => files({
      list: [
        {
          path: 'docs/guide.md',
          text: [
            '```bash',
            'git commit --no-verify -m x',
            '```',
            '',
            '```sh',
            'cat <<EOF >',
            '```'
          ].join('\n')
        }
      ]
    }),
    expected: 2,
    name: 'a doc fence is read like a command, and one it cannot read fails closed'
  },
  {
    context: () => files({
      list: [
        {
          path: 'scripts/clean.mjs',
          text: [
            "import { rmSync } from 'node:fs'",
            "import { spawn } from 'node:child_process'",
            "rmSync('dist', { recursive: true, force: true })",
            "spawn('git', ['push', '--force'])",
            "test.skip('later', () => {})"
          ].join('\n')
        }
      ]
    }),
    expected: 3,
    name: 'a force or skip in code is refused'
  },
  {
    context: () => files({
      list: [
        {
          path: 'scripts/commit.mjs',
          text: [
            "import { spawnSync } from 'node:child_process'",
            "spawnSync('git', ['commit', '-m', 'x'], { env: { HUSKY: '0' } })",
            '// @ts-nocheck'
          ].join('\n')
        }
      ]
    }),
    expected: 2,
    name: 'a hook switched off for a process and an inline directive are refused'
  },
  {
    context: () => files({
      list: [
        {
          path: 'scripts/agent-harness/reaper/platform.mjs',
          text: "spawnSync('taskkill', ['/T', '/F', '/PID', pid])"
        },
        {
          path: 'scripts/other.mjs',
          text: "spawnSync('taskkill', ['/T', '/F', '/PID', pid])"
        }
      ]
    }),
    expected: 1,
    name: 'the registered exceptions pass only where AGENTS.md registers them'
  },
  {
    context: () => files({
      list: [
        {
          path: 'docs/guide.md',
          text: '```bash\ngit show template/main:<file> > <file>\n```'
        },
        {
          path: 'scripts/ok.mjs',
          text: "spawn('git', ['worktree', 'remove', path])\n// the gate refuses an eslint-disable comment"
        }
      ]
    }),
    expected: 0,
    name: 'a placeholder is a word, and a plain command or a comment in prose passes'
  }
]

// The backticked globs of the paragraph "The registered exceptions" of the
// LAW in AGENTS.md.
const registeredInAgents = () => {
  const text = readFileSync(join(REPO_ROOT, 'AGENTS.md'), 'utf8')
  const paragraph = text
    .slice(text.indexOf('**The registered exceptions**'))
    .split(/\r?\n\r?\n/u)
    .slice(0, 2)
    .join('\n')
  return [...paragraph.matchAll(/`([^`\s]+\/[^`\s]+)`/gu)]
    .map(([, glob]) => glob)
    .filter((glob) => /\.(?:mjs|js|ts)$|\*\*$/u.test(glob))
    .toSorted()
}

const runSweep = ({ args, env = {} }) =>
  spawnSync(process.execPath, [join(REPO_ROOT, 'scripts/verify-no-force.mjs'), ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: { ...process.env, ...env }
  })

// The sweep failed, said why, and printed no pass.
const assertNoSweep = ({ result, why }) => {
  assert.equal(result.status, 1, result.stdout)
  assert.match(result.stderr, why)
  assert.equal(result.stdout, '')
}

const checks = [
  {
    name: 'every finding says what to do instead',
    run: () => {
      const findings = cases.flatMap(({ context }) => gate.run(context()))
      const fixes = Object.values(SWEEP_FIX)
      assert.deepEqual(
        findings.filter(
          (finding) => !fixes.some((fix) => finding.endsWith(`: ${fix}`))
        ),
        []
      )
      assert.deepEqual(
        fixes.filter(
          (fix) => !findings.some((finding) => finding.endsWith(`: ${fix}`))
        ),
        [],
        'a fix no case shows'
      )
    }
  },
  {
    name: 'the cases fail against a blind gate',
    run: () =>
      assert.equal(
        runCases({ cases, gate: blindGate({ gate }) }).length,
        cases.filter(({ expected }) => expected > 0).length
      )
  },
  {
    name: 'the exception list equals the registered exceptions of AGENTS.md',
    run: () =>
      assert.deepEqual(
        [...new Set(REGISTERED_EXCEPTIONS.map(({ glob }) => glob))].toSorted(),
        registeredInAgents()
      )
  },
  {
    name: 'the sweep finds nothing in this repository',
    run: () => {
      const result = runSweep({ args: [] })
      assert.equal(result.status, 0, result.stderr)
    }
  },
  {
    name: 'a git that fails is no clean sweep',
    run: () =>
      withScratchTree({
        files: { 'a.txt': 'a' },
        prefix: 'verify-no-force-',
        use: ({ root }) =>
          assertNoSweep({
            result: runSweep({ args: [], env: { GIT_DIR: join(root, 'missing') } }),
            why: /git ls-files failed: .*not a git repository/u
          })
      })
  },
  {
    name: 'a git that lists no file is no clean sweep',
    run: () =>
      withScratchTree({
        files: { 'a.txt': 'a' },
        prefix: 'verify-no-force-',
        use: ({ root }) => {
          spawnSync('git', ['init', '-q'], { cwd: root })
          assertNoSweep({
            result: runSweep({ args: [], env: { GIT_DIR: join(root, '.git') } }),
            why: /git ls-files lists no file/u
          })
        }
      })
  },
  {
    name: '--path with a file no reader takes, or with none, is no clean sweep',
    run: () => {
      assertNoSweep({
        result: runSweep({ args: ['--path', 'pnpm-lock.yaml'] }),
        why: /no reader takes pnpm-lock\.yaml/u
      })
      assertNoSweep({
        result: runSweep({ args: ['--path'] }),
        why: /--path names no file/u
      })
    }
  },
  {
    name: 'one file is checked with --path, and the doc names the one-file checks',
    run: () =>
      withScratchTree({
        files: { 'scripts/push.sh': 'git push --force\n' },
        prefix: 'verify-no-force-',
        use: ({ root }) => {
          const result = spawnSync(
            process.execPath,
            [
              join(REPO_ROOT, 'scripts/verify-no-force.mjs'),
              '--path',
              join(root, 'scripts/push.sh').replaceAll('\\', '/')
            ],
            { cwd: REPO_ROOT, encoding: 'utf8' }
          )
          assert.equal(result.status, 1)
          assert.match(result.stderr, /1 problem\(s\) across 1 tracked file\(s\)/u)
          const standards = readFileSync(join(REPO_ROOT, 'docs/code-standards.md'), 'utf8')
          assert.match(standards, /pnpm exec eslint <path>/u)
          assert.match(standards, /pnpm verify:no-force --path <path>/u)
        }
      })
  }
]

registerCases({ cases, checks, gate, meta: import.meta })
