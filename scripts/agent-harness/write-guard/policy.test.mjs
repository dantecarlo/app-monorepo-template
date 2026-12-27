#!/usr/bin/env node
// ---------------------------------------------------------------------------
// policy — the rule files and the actor a payload names, read from `.agents/contracts/write-guard.json` and
// `.agents/agent-context.json`. The committed files are judged too: every
// rule glob matches a file git lists, and the agents the guard polices are
// declared as the owner decided.
//
// Usage:
//   node --test scripts/agent-harness/write-guard/policy.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, posix, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { withScratchTree } from '../../gate/scratch.mjs'
import { gitFreeEnv } from '../../git-free-env.mjs'
import { globToRegExp } from '../../manifest.mjs'
import { lockedRuleFor } from './approvals.mjs'
import {
  actorFor,
  AGENT_CONTEXT_FILE,
  APPROVAL_RULE,
  APPROVALS_MODE,
  approvalsModeOf,
  assertPolicy,
  CHANGE_FOLDER_RULE,
  GIT_RULE,
  heldFoldersOf,
  heldRuleFor,
  homeHeldRuleFor,
  homeRuleFor,
  loadGuardFiles,
  POLICY_FILE,
  ruleFor
} from './policy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..', '..')
const PATH_SEPARATOR = '\0'
const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024

const committed = loadGuardFiles({ root: REPO_ROOT })
const policy = committed.policy

const listedFiles = () => {
  const result = spawnSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      env: gitFreeEnv(),
      maxBuffer: GIT_OUTPUT_LIMIT
    }
  )
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.split(PATH_SEPARATOR).filter(Boolean)
}

const POLICY = {
  ruleFiles: [
    { glob: 'AGENTS.md', what: 'the LAWs' },
    { glob: '**/*allowlist*.json', what: 'an allowlist' },
    { glob: '.claude/skills/**', what: 'a skill' }
  ]
}

test('the committed policy and agent context both read', () => {
  assert.ok(!(policy instanceof Error), String(policy))
  assert.ok(
    !(committed.agentContext instanceof Error),
    String(committed.agentContext)
  )
  assert.doesNotThrow(() => assertPolicy({ policy }))
})

// A glob that starts `~/` names a file of the user's home folder, which no
// checkout lists; the next test reads those through the home folder.
test('every checkout rule glob of the committed policy matches a file git lists', () => {
  const files = listedFiles()
  const unmatched = policy.ruleFiles
    .map(({ glob }) => glob)
    .filter((glob) => !glob.startsWith('~/'))
    .filter(
      (glob) =>
        !files.some((file) =>
          globToRegExp({ pattern: glob.toLowerCase() }).test(
            file.toLowerCase()
          )
        )
    )
  assert.deepEqual(unmatched, [], `globs matching nothing: ${unmatched}`)
})

test('the committed policy guards the user-level Claude Code settings, by their path in the home folder', () => {
  ;[
    '.claude/settings.json',
    '.claude/settings.local.json'
  ].forEach((relative) => {
    assert.notEqual(homeRuleFor({ policy, relative }), undefined, relative)
    assert.equal(
      ruleFor({ policy, relative: `x/${relative}` })?.glob,
      undefined
    )
  })
  assert.equal(
    homeRuleFor({ policy, relative: '.claude/CLAUDE.md' }),
    undefined
  )
  assert.equal(homeRuleFor({ policy, relative: 'AGENTS.md' }), undefined)
})

test('a .git anywhere below a checkout root is a rule path, whatever the policy lists', () => {
  ;[
    '.git',
    '.git/config',
    '.agents/.git',
    'a/.GIT/HEAD'
  ].forEach((relative) => {
    assert.equal(
      ruleFor({ policy: { ruleFiles: [] }, relative })?.glob,
      GIT_RULE.glob,
      relative
    )
  })
  assert.equal(
    ruleFor({ policy, relative: 'docs/.github/x.md' }),
    undefined
  )
  assert.equal(ruleFor({ policy, relative: 'docs/a.git' }), undefined)
})

;[
  'eslint.config.mjs',
  'eslint.rules.mjs',
  'eslint-local-rules/rules/style-positions-only.mjs',
  'commitlint.config.js',
  '.prettierrc.json',
  '.prettierignore',
  'knip.json',
  'eslint-style-positioning-allowlist.json',
  'apps/web/some-allowlist.json',
  'scripts/verify-english.mjs',
  'scripts/verify-english.allow.json',
  '.agents/contracts/dependencies.json',
  '.agents/contracts/write-guard.json',
  '.claude/skills/sdd/SKILL.md',
  '.claude/skills/sdd/.hidden',
  'AGENTS.md',
  'agents.md',
  'template.manifest.json',
  '.claude/settings.json',
  '.claude/settings.local.json',
  '.agents/agent-context.json',
  '.agents/hooks.json',
  '.agents/harness.config.json',
  'scripts/agent-harness/write-guard/decide.mjs',
  'scripts/agent-harness/no-force/forms.mjs',
  'scripts/manifest.mjs',
  'scripts/manifest.constant.mjs',
  'scripts/manifest-owners.mjs',
  'scripts/manifest-owners.constant.mjs',
  'scripts/template-identity.mjs',
  'scripts/template-identity.constant.mjs',
  '.agents/agents/validator.agent.md',
  '.claude/agents/validator.md',
  '.husky/pre-commit',
  '.github/workflows/ci.yml',
  'openspec/changes/2026-12-05-lint/approval.json',
  'openspec/changes/archive/2026-12-05-lint/approval.json'
].forEach((relative) => {
  test(`the committed policy makes ${relative} a rule file`, () => {
    assert.notEqual(ruleFor({ policy, relative }), undefined)
  })
})

;[
  'package.json',
  'docs/harness.md',
  'apps/web/src/app/page.tsx',
  'scripts/agent-harness/adapters.mjs',
  'scripts/check-identity.mjs',
  '.codex/agents/validator.toml'
].forEach((relative) => {
  test(`the committed policy leaves ${relative} out`, () => {
    assert.equal(ruleFor({ policy, relative }), undefined)
  })
})

// A module the hook loads can switch the guard off quietly (a top-level
// `process.exit(0)` prints nothing), so every one of them is a rule file.
const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*)'(\.{1,2}\/[^']+)'/gu

const modulesLoadedBy = ({ entry }) => {
  const seen = new Set()
  const visit = ({ path }) => {
    if (seen.has(path)) return
    seen.add(path)
    const text = readFileSync(resolve(REPO_ROOT, path), 'utf8')
    ;[...text.matchAll(IMPORT)].forEach(([, specifier]) =>
      visit({
        path: posix.normalize(posix.join(posix.dirname(path), specifier))
      })
    )
  }
  visit({ path: entry })
  return [...seen].sort()
}

test('every module the Claude Code hook loads is a rule file', () => {
  const loaded = modulesLoadedBy({
    entry: 'scripts/agent-harness/write-guard/claude-hook.mjs'
  })
  assert.ok(loaded.includes('scripts/manifest.mjs'), loaded.join(', '))
  assert.deepEqual(
    loaded.filter(
      (relative) => ruleFor({ policy, relative }) === undefined
    ),
    []
  )
})

test('every module the no-force hook loads is a rule file', () => {
  const loaded = modulesLoadedBy({
    entry: 'scripts/agent-harness/no-force/claude-hook.mjs'
  })
  assert.ok(
    loaded.includes('scripts/agent-harness/no-force/forms.mjs'),
    loaded.join(', ')
  )
  assert.deepEqual(
    loaded.filter(
      (relative) => ruleFor({ policy, relative }) === undefined
    ),
    []
  )
})

// Everything the guard reads, loads or is wired by would let an approval
// switch it off, so no approval covers any of it (approvals.mjs).
test('a policy with no approvals key, or an unknown value, reads as stable', () => {
  const { ruleFiles } = policy
  ;[undefined, 'yes', 'Build', true, null].forEach((approvals) => {
    const read =
      approvals === undefined ? { ruleFiles } : { approvals, ruleFiles }
    assert.equal(
      approvalsModeOf({ policy: read }),
      APPROVALS_MODE.stable,
      String(approvals)
    )
  })
  assert.equal(
    approvalsModeOf({ policy: { approvals: 'build', ruleFiles } }),
    APPROVALS_MODE.build
  )
  assert.equal(
    approvalsModeOf({ policy: { approvals: 'stable', ruleFiles } }),
    APPROVALS_MODE.stable
  )
})

test('the committed policy sets its approvals to one of the two modes', () => {
  assert.ok(Object.values(APPROVALS_MODE).includes(policy.approvals))
})

test('the real policy marks every file of the guard as one no approval covers', () => {
  const guardFiles = [
    ...modulesLoadedBy({
      entry: 'scripts/agent-harness/write-guard/claude-hook.mjs'
    }),
    ...modulesLoadedBy({
      entry: 'scripts/agent-harness/no-force/claude-hook.mjs'
    }),
    ...['write-guard', 'no-force'].flatMap((guard) =>
      ['codex-hook.mjs', 'opencode-plugin.mjs'].flatMap((entry) =>
        modulesLoadedBy({ entry: `scripts/agent-harness/${guard}/${entry}` })
      )
    ),
    POLICY_FILE,
    AGENT_CONTEXT_FILE,
    '.agents/hooks.json',
    '.claude/settings.json',
    '.claude/settings.local.json',
    '.codex/config.toml',
    '.codex/hooks.json',
    '.opencode/plugins/no-force.js',
    '.opencode/plugins/write-guard.js',
    'opencode.json',
    'openspec/changes/2026-12-05-lint/approval.json',
    '.git/config'
  ]
  assert.deepEqual(
    guardFiles.filter(
      (relative) => lockedRuleFor({ policy, relative }) === undefined
    ),
    []
  )
  assert.deepEqual(
    policy.ruleFiles
      .filter(({ glob }) => glob.startsWith('~/'))
      .filter(({ approvable }) => approvable !== false)
      .map(({ glob }) => glob),
    []
  )
})

test('the real policy leaves the rule files of the work approvable', () => {
  ;[
    'eslint.config.mjs',
    'eslint-local-rules/rules/style-positions-only.mjs',
    '.agents/contracts/dependencies.json',
    '.claude/skills/sdd/SKILL.md',
    'AGENTS.md',
    'template.manifest.json'
  ].forEach((relative) => {
    assert.equal(lockedRuleFor({ policy, relative }), undefined, relative)
  })
})

test('a rule names the glob that matched and what it guards', () => {
  assert.deepEqual(
    ruleFor({ policy: POLICY, relative: 'docs/x-allowlist.json' }),
    { glob: '**/*allowlist*.json', what: 'an allowlist' }
  )
})

test('an approval record is a rule file whatever the policy lists', () => {
  assert.deepEqual(
    ruleFor({
      policy: { ruleFiles: [{ glob: 'AGENTS.md', what: 'x' }] },
      relative: 'openspec/changes/2026-12-05-lint/approval.json'
    }),
    { glob: APPROVAL_RULE.glob, what: APPROVAL_RULE.what }
  )
})

test('assertPolicy accepts an approvable of true or false', () => {
  assert.doesNotThrow(() =>
    assertPolicy({
      policy: {
        ruleFiles: [
          { approvable: false, glob: 'a', what: 'x' },
          { approvable: true, glob: 'b', what: 'y' }
        ]
      }
    })
  )
})

;[
  ['a policy that is not an object', []],
  ['a policy with no ruleFiles', {}],
  ['a policy with an empty ruleFiles', { ruleFiles: [] }],
  ['a rule with no glob', { ruleFiles: [{ what: 'x' }] }],
  ['a rule with no what', { ruleFiles: [{ glob: 'x' }] }],
  [
    'a rule whose approvable is no boolean',
    { ruleFiles: [{ approvable: 'no', glob: 'x', what: 'y' }] }
  ],
  ['an unreadable policy', new Error('does not parse')]
].forEach(([name, broken]) => {
  test(`assertPolicy refuses ${name}`, () => {
    assert.throws(
      () => assertPolicy({ policy: broken }),
      /\.agents\/contracts\/write-guard\.json/
    )
  })
})

// The policy holds its rule files and nothing that silences the guard.
test('assertPolicy accepts a policy that names its rule files alone', () => {
  assert.doesNotThrow(() =>
    assertPolicy({ policy: { ruleFiles: POLICY.ruleFiles } })
  )
})

test('a missing or corrupt guard file loads as an Error naming the file', () => {
  withScratchTree({
    files: { [AGENT_CONTEXT_FILE]: '{ "agents": ' },
    prefix: 'write-guard-policy-',
    use: ({ root }) => {
      const loaded = loadGuardFiles({ root })
      assert.ok(loaded.policy instanceof Error)
      assert.match(loaded.policy.message, /write-guard\.json/)
      assert.ok(loaded.agentContext instanceof Error)
      assert.match(loaded.agentContext.message, /agent-context\.json/)
    }
  })
})

test('the committed agent context makes validator read-only and sdd-steward a writer', () => {
  const { agents } = committed.agentContext
  assert.equal(agents.validator.writes, false)
  assert.equal(agents['sdd-steward'].writes, true)
})

const CONTEXT = {
  agents: {
    'e2e-author': {
      surface: ['apps/mobile/.maestro/', 'docs/qa'],
      writes: true
    },
    'sdd-steward': { writes: true },
    validator: { writes: false }
  }
}

;[
  [
    'a payload with no agent_type is the main session',
    {},
    CONTEXT,
    'main'
  ],
  [
    'an agent the context does not list is a writer',
    { agent_type: 'general-purpose' },
    CONTEXT,
    'writer'
  ],
  [
    'writes: true is a writer',
    { agent_type: 'sdd-steward' },
    CONTEXT,
    'writer'
  ],
  [
    'writes: false is read-only',
    { agent_type: 'validator' },
    CONTEXT,
    'read-only'
  ],
  [
    'a surface holds a writer',
    { agent_type: 'e2e-author' },
    CONTEXT,
    'surface'
  ],
  [
    'a subagent under an unreadable context is unknown',
    { agent_type: 'general-purpose' },
    new Error('does not parse'),
    'unknown'
  ],
  [
    'an entry whose writes is not a boolean is unknown',
    { agent_type: 'validator' },
    { agents: { validator: { writes: 'no' } } },
    'unknown'
  ],
  [
    'an entry whose surface is not a list of folders is unknown',
    { agent_type: 'e2e-author' },
    { agents: { 'e2e-author': { surface: 'docs/qa', writes: true } } },
    'unknown'
  ],
  [
    'the main session needs no agent context',
    {},
    new Error('does not parse'),
    'main'
  ]
].forEach(([label, payload, context, expected]) => {
  test(`actorFor: ${label}`, () => {
    assert.equal(
      actorFor({ agentContext: context, payload }).kind,
      expected
    )
  })
})

test('a surface actor carries its folders, normalised', () => {
  assert.deepEqual(
    actorFor({
      agentContext: CONTEXT,
      payload: { agent_type: 'e2e-author' }
    }).surface,
    ['apps/mobile/.maestro', 'docs/qa']
  )
})

test('the policy file the hook reads is the contract under .agents/contracts', () => {
  assert.equal(POLICY_FILE, '.agents/contracts/write-guard.json')
  assert.equal(AGENT_CONTEXT_FILE, '.agents/agent-context.json')
})

// -- a folder that holds rule files --------------------------------------------
const HELD_POLICY = {
  ruleFiles: [
    { glob: 'AGENTS.md', what: 'the LAWs' },
    { glob: '.claude/skills/**', what: 'a skill' },
    { glob: 'scripts/verify-*', what: 'a gate' },
    { glob: '**/*allowlist*.json', what: 'an allowlist' },
    { glob: '~/.claude/settings.json', what: 'the user-level settings' }
  ]
}

;[
  ['.claude', '.claude/skills/**'],
  ['.Claude/', '.claude/skills/**'],
  ['.claude/skills', '.claude/skills/**'],
  ['scripts', 'scripts/verify-*']
].forEach(([relative, glob]) => {
  test(`a folder holds the rule files a glob reads below it: ${relative}`, () => {
    const rule = heldRuleFor({ policy: HELD_POLICY, relative })
    assert.equal(rule?.glob, glob)
    assert.equal(rule.held, true)
  })
})

;[
  '',
  'apps',
  'apps/web/.next',
  'scripts/gate',
  '.claude/agents'
].forEach((relative) => {
  test(`a folder that holds no rule file, or the root, holds none: "${relative}"`, () => {
    assert.equal(heldRuleFor({ policy: HELD_POLICY, relative }), undefined)
  })
})

test('an SDD change folder holds an approval record whatever the policy lists, the archive folder and the folders inside a change none', () => {
  ;[
    'openspec/changes/2026-12-05-fake',
    'OpenSpec/Changes/x/'
  ].forEach((relative) => {
    const rule = heldRuleFor({ policy: HELD_POLICY, relative })
    assert.equal(rule?.glob, CHANGE_FOLDER_RULE.glob, relative)
    assert.equal(rule.held, true)
  })
  ;[
    'openspec/changes/archive',
    'openspec/changes/x/specs',
    'openspec/changes/archive/x'
  ].forEach((relative) => {
    assert.equal(
      heldRuleFor({ policy: HELD_POLICY, relative }),
      undefined,
      relative
    )
  })
  assert.equal(
    ruleFor({ policy: HELD_POLICY, relative: 'openspec/changes/x' }),
    undefined
  )
})

test('a folder of the home folder holds the user-level settings', () => {
  assert.equal(
    homeHeldRuleFor({ policy: HELD_POLICY, relative: '.claude' })?.glob,
    '~/.claude/settings.json'
  )
  assert.equal(
    homeHeldRuleFor({ policy: HELD_POLICY, relative: '' }),
    undefined
  )
  assert.equal(
    heldRuleFor({ policy: HELD_POLICY, relative: '~' }),
    undefined
  )
})

test('heldFoldersOf lists every folder below which a glob matches', () => {
  assert.deepEqual(heldFoldersOf({ glob: '.claude/skills/**' }), [
    '.claude/skills',
    '.claude'
  ])
  assert.deepEqual(heldFoldersOf({ glob: 'scripts/verify-*' }), [
    'scripts'
  ])
  assert.deepEqual(heldFoldersOf({ glob: 'AGENTS.md' }), [])
  assert.deepEqual(heldFoldersOf({ glob: '**/*allowlist*.json' }), [])
})
