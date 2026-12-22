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
import { gitFreeEnv } from './git-free-env.mjs'
import {
  LISTING_BYTES,
  NOT_READ,
  REGISTERED_EXCEPTIONS,
  REPO_ROOT,
  SWEEP_FIX
} from './verify-no-force.constant.mjs'
import { kindOf } from './verify-no-force.detect.mjs'
import { gate, trackedPaths } from './verify-no-force.mjs'

const files = ({ list }) => ({ files: list })

const SHIP_PATH = 'scripts/ship.mjs'

const VALUES_PATH = 'scripts/ship.constant.mjs'

// A file that starts a process with values it keeps in a constant, and the
// other files those values come from.
const shipping = ({ others = {}, path = SHIP_PATH, text }) =>
  files({
    list: [
      { path, text },
      ...Object.entries(others).map(([other, source]) => ({
        path: other,
        text: source
      }))
    ]
  })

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
  ...[
    {
      name: 'a git hook is read as a shell script',
      path: '.husky/pre-push',
      text: 'pnpm lint\ngit push --force\n'
    },
    {
      name: 'a PowerShell script is read as PowerShell',
      path: 'scripts/clean.ps1',
      text: 'Get-Item dist\nRemove-Item -Recurse -Force dist\n'
    },
    {
      name: 'a run step of a workflow is read',
      path: '.github/workflows/ship.yml',
      text: 'jobs:\n  ship:\n    steps:\n      - run: git push --force\n'
    },
    {
      name: 'every line of a run block of a workflow is read',
      path: '.github/workflows/ship.yml',
      text: 'jobs:\n  ship:\n    steps:\n      - run: |\n          pnpm build\n          git clean -fdx\n'
    },
    {
      name: 'a JSON command is read with its arguments',
      path: '.mcp.json',
      text: JSON.stringify({ servers: { git: { args: ['push', '--force'], command: 'git' } } })
    },
    ...[
      'xit',
      'xtest',
      'xdescribe',
      'test.todo',
      'it.skip',
      'describe.skip',
      'test.skip.each(ROWS)',
      'describe.skip.each(ROWS)',
      'test.concurrent.skip.for(ROWS)',
      'test.skip.each`a | b`',
      'test.skipIf(IS_WINDOWS)',
      'describe.runIf(IS_WINDOWS)',
      'test.skipIf(IS_WINDOWS).each(ROWS)',
      'xit.each(ROWS)'
    ].map((spelling) => ({
      name: `a skipped test is refused however it is spelled: ${spelling}`,
      path: 'scripts/__tests__/later.test.mjs',
      text: `${spelling}('later', () => {})`
    })),
    ...[
      { code: "test('later', { skip: true }, run)", why: 'skip' },
      { code: "test('later', { todo: true }, run)", why: 'todo' },
      { code: "test('later', { skip }, run)", why: 'a shorthand' },
      { code: "test('later', { 'skip': IS_WINDOWS }, run)", why: 'a quoted key' },
      { code: "test.each(ROWS)('%s', { skip: true }, run)", why: 'a table' }
    ].map(({ code, why }) => ({
      name: `a test switched off by its options is refused: ${why}`,
      path: 'scripts/__tests__/later.test.mjs',
      text: code
    })),
    ...[
      { code: 'execSync(`git push --force ${branch}`)', why: 'a template' },
      { code: "execSync('git push ' + '--force ' + branch)", why: 'a concatenation' },
      { code: 'execSync(`git -C ${root} clean -fdx`)', why: 'an option after an expression' },
      { code: "spawnSync('git', ['push', `--force-with-lease=${ref}`])", why: 'a template argument' },
      { code: "spawnSync('git', ['push', '--' + 'force'])", why: 'a concatenated argument' },
      { code: "execSync(command, { env: { HUSKY: '0' } })", why: 'a hook switched off for a command held in a name' },
      { code: "spawnSync('git', args, { env: { HUSKY: 0 } })", why: 'a hook switched off with a number' },
      { code: `execSync('git push --force'${" + ' '".repeat(400)})`, why: 'a long concatenation' }
    ].map(({ code, why }) => ({
      name: `a command is read however it is written: ${why}`,
      path: 'scripts/ship.mjs',
      text: code
    })),
    {
      name: 'a JSON file that does not parse fails closed',
      path: 'package.json',
      text: '{ "scripts": { "ship": "git push origin" }'
    },
    {
      name: 'a JSON config with comments is read',
      path: '.vscode/tasks.json',
      text: '{\n  // ships\n  "tasks": [{ "command": "git push --force" }],\n}\n'
    },
    {
      name: 'a directive on the last line of a block comment is refused',
      path: 'apps/web/src/a.ts',
      text: "/* vendor types are wrong\n   @ts-ignore */\nconst a: number = 'a'"
    },

    {
      name: 'a file of a kind nobody classified fails: a Python script',
      path: 'scripts/report.py',
      text: "import os\nos.system('git push --force')\n"
    },
    {
      name: 'a file of a kind nobody classified fails: a file with no extension',
      path: 'tools/Makefile',
      text: 'ship:\n\tgit push\n'
    },
    {
      name: 'a JSDoc the TypeScript parser never finishes does not stop the sweep',
      path: 'scripts/a.mjs',
      text: "/** @why-*/\nrmSync('a', { force: true })\n"
    },
    {
      name: 'a directive of the Node coverage tool is refused',
      path: 'scripts/a.mjs',
      text: '/* node:coverage ignore next 2 */\nexport const a = 1'
    }
  ].map(({ name, path, text }) => ({
    context: () => files({ list: [{ path, text }] }),
    expected: 1,
    name
  })),
  ...[
    {
      text: "const FLAG = '--force'\nspawnSync('git', ['push', FLAG])",
      why: 'a constant of the file'
    },
    {
      others: { [VALUES_PATH]: "export const FLAG = '--force'\n" },
      text: "import { FLAG } from './ship.constant.mjs'\nspawnSync('git', ['push', FLAG])",
      why: 'a constant of another file'
    },
    {
      others: { [VALUES_PATH]: "export const FLAG = '--force'\n" },
      text: "import * as VALUES from './ship.constant.mjs'\nspawnSync('git', ['push', VALUES.FLAG])",
      why: 'a constant of a file imported whole'
    },
    {
      others: {
        'packages/core/src/git/ship.constant.ts': "export const FLAG = '--force'\n"
      },
      path: 'packages/core/src/git/ship.helper.ts',
      text: "import { FLAG } from '#src/git/ship.constant'\nspawnSync('git', ['push', FLAG])",
      why: 'a constant of its package, through the alias'
    },
    {
      others: {
        'packages/core/package.json': JSON.stringify({
          exports: { '.': './src/index.ts' },
          name: '@app/core'
        }),
        'packages/core/src/git.constant.ts': "export const FLAG = '--force'\n",
        'packages/core/src/index.ts': "export { FLAG as PUSH_FLAG } from '#src/git.constant'\n"
      },
      path: 'apps/web/scripts/ship.ts',
      text: "import { PUSH_FLAG } from '@app/core'\nspawnSync('git', ['push', PUSH_FLAG])",
      why: 'a constant another package re-exports under another name'
    },
    {
      text: "const ARGS = ['push', '--force']\nspawnSync('git', ARGS)",
      why: 'the whole list'
    },
    {
      text: "const BASE = ['--force']\nspawnSync('git', ['push', ...BASE, branch])",
      why: 'a list spread into the arguments'
    },
    {
      text: "const FLAGS = { FORCE: '--force' }\nspawnSync('git', ['push', FLAGS.FORCE])",
      why: 'a member of an object'
    },
    {
      text: "const FLAGS = Object.freeze({ FORCE: '--force' })\nspawnSync('git', ['push', FLAGS.FORCE])",
      why: 'a member of a frozen object'
    },
    {
      text: "const PROGRAM = 'git'\nconst FLAG = '-f'\nexecFile(PROGRAM, ['push', FLAG])",
      why: 'the program and its option'
    },
    {
      text: "const COMMAND = 'git push --force'\nexecSync(COMMAND)",
      why: 'a shell string'
    },
    {
      text: "const FLAG = '--force'\nexecSync(`git push ${FLAG} ${branch}`)",
      why: 'a part of a template'
    },
    {
      text: "spawnSync('git', ['push', isSure ? '--force' : '--quiet'])",
      why: 'one side of a condition'
    },
    {
      text: "spawnSync('git', ['push', ...(isSure ? ['--force'] : [])])",
      why: 'a list added on a condition'
    },
    {
      text: "spawnSync(isWindows ? 'taskkill' : 'kill', ['/F', pid])",
      why: 'a program chosen on a condition'
    },
    {
      text: [
        'export const pull = () => {',
        "  const args = ['pull']",
        "  return spawnSync('git', args)",
        '}',
        'export const push = () => {',
        "  const args = ['push', '--force']",
        "  return spawnSync('git', args)",
        '}'
      ].join('\n'),
      why: 'a name two functions declare'
    },
    {
      text: "const OPTIONS = { force: true, recursive: true }\nrmSync('dist', OPTIONS)",
      why: 'the options object'
    },
    {
      text: "const BASE = { force: true }\nrmSync('dist', { recursive: true, ...BASE })",
      why: 'an object spread into the options'
    },
    {
      text: "const ENV = { HUSKY: '0' }\nspawnSync('git', ['commit'], { env: { ...process.env, ...ENV } })",
      why: 'the environment that switches a hook off'
    },
    {
      text: "const OPTIONS = { skip: true }\ntest('later', OPTIONS, run)",
      why: 'the options that skip a test'
    }
  ].map(({ why, ...planted }) => ({
    context: () => shipping(planted),
    expected: 1,
    name: `a force kept in a constant is refused: ${why}`
  })),
  {
    context: () => shipping({
      text: [
        "const FLAG = '--force'",
        "const ARGS = ['push', '--set-upstream']",
        "export const push = ({ FLAG, args }) => spawnSync('git', ['push', FLAG, ...args])",
        "export const ship = () => spawnSync('git', ARGS)",
        'console.log(FLAG)'
      ].join('\n')
    }),
    expected: 0,
    name: 'a constant with no force, one no command takes and a parameter of the same name pass'
  },
  {
    context: () => shipping({
      others: {
        [VALUES_PATH]: "import { LOOP } from './ship.mjs'\nexport const FLAG = LOOP\nexport * from './ship.mjs'\n"
      },
      text: [
        "import { FLAG } from './ship.constant.mjs'",
        "export * from './ship.constant.mjs'",
        'export const LOOP = FLAG',
        'const SELF = isSure ? SELF : FLAG',
        "spawnSync('git', ['push', LOOP, SELF])",
        "rmSync('dist', { force: true })"
      ].join('\n')
    }),
    expected: 1,
    name: 'constants that name each other end the search, and the rest of the file is read'
  },
  {
    context: () => files({
      list: [
        {
          path: 'packages/tooling/src/process-tree.mjs',
          text: "import { TREE_ARGS } from './process-tree.constant.mjs'\nexecFile('taskkill', ['/pid', pid, ...TREE_ARGS])"
        },
        {
          path: 'packages/tooling/src/other.mjs',
          text: "import { TREE_ARGS } from './process-tree.constant.mjs'\nexecFile('taskkill', ['/pid', pid, ...TREE_ARGS])"
        },
        {
          path: 'packages/tooling/src/process-tree.constant.mjs',
          text: "export const TREE_ARGS = ['/T', '/F']\n"
        }
      ]
    }),
    expected: 1,
    name: 'a registered exception passes at its call, wherever its constant is kept'
  },
  {
    context: () => files({
      list: [
        {
          path: '.github/workflows/ci.yml',
          text: 'jobs:\n  test:\n    steps:\n      - run: pnpm test\n        continue-on-error: false\n'
        },
        {
          path: 'scripts/__tests__/now.test.mjs',
          text: "test('now', { skip: false }, () => {})\ntest('also', { todo: false }, () => {})"
        }
      ]
    }),
    expected: 0,
    name: 'a step that stops on an error and a test that runs pass, also when they say so'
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
          text: [
            "spawn('git', ['worktree', 'remove', path])",
            'execSync(`git push origin ${branch}`)',
            'execSync(command)',
            "PATTERN.exec('a' + text)",
            '// the gate refuses an eslint-disable comment'
          ].join('\n')
        },
        {
          path: 'scripts/__tests__/rows.test.mjs',
          text: [
            "test.each([{ skip: true }])('$skip', run)",
            "test.extend({ todo: fixture })('a', run)",
            "describe.each(ROWS)('%s', { retry: 2 }, run)"
          ].join('\n')
        },
        { path: 'tsconfig.json', text: '{\n  /* strict */\n  "compilerOptions": { "strict": true },\n}\n' }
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

// Paths no kind of the sweep may take: a reader or an entry that matched
// them would match every file.
const ANY_FILE = ['a/b/c.zz9', 'a/b/NOEXTENSION', 'z', '.z', 'a/.z9']

const checks = [
  {
    name: 'the SDD config is read: every command an agent runs from it',
    run: () => {
      const findingsOf = ({ text }) =>
        gate.run(files({ list: [{ path: 'openspec/config.yaml', text }] }))
      assert.deepEqual(
        findingsOf({
          text: [
            'testing:',
            "  test_command: 'pnpm validate --no-verify'",
            '  linter:',
            "    command: 'git push --force'",
            "    note: 'git clean -fdx is only prose'",
            "    tool: 'pnpm lint --force'"
          ].join('\n')
        }).map((finding) => finding.split(' — ')[0]),
        ['openspec/config.yaml:2', 'openspec/config.yaml:4']
      )
      const [unreadable] = findingsOf({
        text: "testing:\n  linter:\n    command: 'pnpm lint (turbo run lint)'\n"
      })
      assert.ok(unreadable.endsWith(`: ${SWEEP_FIX.UNREADABLE}`), unreadable)
      assert.deepEqual(
        findingsOf({ text: "testing:\n  linter:\n    command: 'pnpm lint'\n" }),
        []
      )
    }
  },
  {
    name: 'every tracked file of this repository is read or listed as not read',
    run: () => {
      const { stdout } = spawnSync('git', ['ls-files', '-z'], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
        env: gitFreeEnv(),
        maxBuffer: LISTING_BYTES
      })
      const paths = stdout.split('\0').filter((path) => path !== '')
      assert.ok(paths.length > 0)
      assert.deepEqual(
        paths.filter((path) => kindOf({ path }).kind === undefined),
        []
      )
    }
  },
  {
    name: 'a file of a kind nobody classified is named, with how to classify it',
    run: () => {
      const [finding] = gate.run(
        files({ list: [{ path: 'scripts/report.py', text: 'import os\n' }] })
      )
      assert.equal(
        finding,
        `scripts/report.py:1 — a file of a kind the sweep neither reads nor lists as not read: ${SWEEP_FIX.UNCLASSIFIED}`
      )
      assert.match(SWEEP_FIX.UNCLASSIFIED, /readers.+verify-no-force\.detect\.mjs/u)
      assert.match(SWEEP_FIX.UNCLASSIFIED, /NOT_READ.+verify-no-force\.constant\.mjs/u)
    }
  },
  {
    name: 'no kind of the sweep takes every file',
    run: () => {
      assert.deepEqual(
        ANY_FILE.filter((path) => kindOf({ path }).kind !== undefined),
        []
      )
      NOT_READ.forEach(({ kind, why }) => {
        assert.ok(why.length > 0, String(kind))
        assert.equal(kind.flags.includes('i'), false, String(kind))
      })
    }
  },
  {
    name: 'a kind listed as not read passes, with or without a file of it in the tree',
    run: () => {
      assert.deepEqual(
        gate.run(
          files({
            list: [
              { path: 'apps/web/public/logo.png', text: '' },
              { path: 'LICENSE', text: 'MIT' },
              { path: 'packages/x/.gitkeep', text: '' }
            ]
          })
        ),
        []
      )
      assert.deepEqual(gate.run(files({ list: [] })), [])
    }
  },
  {
    name: 'a finding names its file and the line the force is on',
    run: () => {
      const placeOf = ({ path, text }) =>
        gate
          .run(files({ list: [{ path, text }] }))
          .map((finding) => finding.split(' — ')[0])
      const push = 'git push --force'
      assert.deepEqual(
        [
          { path: 'scripts/a.sh', text: `pnpm lint\npnpm test\n${push}\n` },
          { path: '.husky/pre-push', text: `\n${push}\n` },
          { path: 'scripts/b.ps1', text: `Get-Item a\n${push}\n` },
          { path: 'docs/c.md', text: `# a\n\n\`\`\`bash\npnpm lint\n${push}\n\`\`\`\n` },
          { path: '.github/workflows/d.yml', text: `jobs:\n  a:\n    steps:\n      - run: ${push}\n        continue-on-error: true\n` },
          { path: 'scripts/e.mjs', text: "const a = 1\n\nspawn('git', ['push', '--force'])\n\ntest.skip('b', () => {})" },
          { path: 'package.json', text: `{\n  "scripts": {\n    "ship": "${push}"\n  }\n}` },
          { path: 'turbo.json', text: '{\n  "a": 1\n  "b": 2\n}' },
          { path: 'openspec/config.yaml', text: "version: '1.0'\ntesting:\n  test_command: 'pnpm validate --no-verify'\n" },
          { path: 'scripts/f.mjs', text: 'const b = 1\n/* why\n   @ts-ignore */\nconst a = 1' }
        ].flatMap((file) => placeOf(file)),
        [
          'scripts/a.sh:3',
          '.husky/pre-push:2',
          'scripts/b.ps1:2',
          'docs/c.md:5',
          '.github/workflows/d.yml:5',
          '.github/workflows/d.yml:4',
          'scripts/e.mjs:3',
          'scripts/e.mjs:5',
          'package.json:3',
          'turbo.json:3',
          'openspec/config.yaml:3',
          'scripts/f.mjs:3'
        ]
      )
    }
  },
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
          assert.match(
            trackedPaths({ root }).problem,
            /git ls-files failed: .*not a git repository/u
          )
      })
  },
  {
    name: 'a git that lists no file is no clean sweep',
    run: () =>
      withScratchTree({
        files: { 'a.txt': 'a' },
        prefix: 'verify-no-force-',
        use: ({ root }) => {
          spawnSync('git', ['init', '-q'], { cwd: root, env: gitFreeEnv() })
          assert.deepEqual(trackedPaths({ root }), {
            problem: 'git ls-files lists no file'
          })
        }
      })
  },
  {
    name: 'the sweep of a git hook reads this repository, not the one GIT_DIR names',
    run: () =>
      withScratchTree({
        files: { 'a.txt': 'a' },
        prefix: 'verify-no-force-',
        use: ({ root }) => {
          const result = runSweep({
            args: [],
            env: { GIT_DIR: join(root, 'missing') }
          })
          assert.equal(result.status, 0, result.stderr)
        }
      })
  },
  {
    name: '--path with a file no reader takes, or with none, is no clean sweep',
    run: () => {
      assertNoSweep({
        result: runSweep({ args: ['--path', 'pnpm-lock.yaml'] }),
        why: /the sweep does not read pnpm-lock\.yaml: /u
      })
      assertNoSweep({
        result: runSweep({ args: ['--path'] }),
        why: /--path names no file/u
      })
    }
  },
  {
    name: 'an absolute path inside the repository is classified as the path it has there',
    run: () => {
      // The spellings an agent's tools hand the one-file check: the
      // platform's own slashes, forward slashes and a drive letter in either
      // case.
      const spellingsOf = ({ relative }) => {
        const native = join(REPO_ROOT, relative)
        const forward = native.replaceAll('\\', '/')
        return [
          native,
          forward,
          forward.replace(/^[A-Z]:/u, (drive) => drive.toLowerCase())
        ]
      }
      ;['.husky/pre-commit', 'openspec/config.yaml'].forEach((relative) =>
        spellingsOf({ relative }).forEach((path) => {
          const result = runSweep({ args: ['--path', path] })
          assert.equal(result.status, 0, `${path}: ${result.stderr}`)
        })
      )
      spellingsOf({ relative: 'pnpm-lock.yaml' }).forEach((path) =>
        assertNoSweep({
          result: runSweep({ args: ['--path', path] }),
          why: /the sweep does not read pnpm-lock\.yaml: the versions pnpm resolved/u
        })
      )
    }
  },
  {
    name: "--path on a file of a kind nobody classified gives the gate's own message",
    run: () =>
      withScratchTree({
        files: { 'scripts/report.py': 'import os\n' },
        prefix: 'verify-no-force-',
        use: ({ root }) => {
          const path = join(root, 'scripts/report.py').replaceAll('\\', '/')
          const result = runSweep({ args: ['--path', path] })
          assert.equal(result.status, 1)
          assert.match(
            result.stderr,
            /a file of a kind the sweep neither reads nor lists as not read/u
          )
          assert.ok(result.stderr.includes(SWEEP_FIX.UNCLASSIFIED))
          // A file no reader takes is never opened: one not on disk gets the
          // same finding, not a crash.
          const gone = runSweep({
            args: ['--path', join(root, 'scripts/gone.py').replaceAll('\\', '/')]
          })
          assert.equal(gone.status, 1)
          assert.ok(gone.stderr.includes(SWEEP_FIX.UNCLASSIFIED), gone.stderr)
        }
      })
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
