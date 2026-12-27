import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const HOOK = join(HERE, 'claude-hook.mjs')

export const REPO_ROOT = resolve(HERE, '..', '..', '..')

export const GUARD_DIRECTORY = 'scripts/agent-harness/write-guard'

// The modules outside the guard's folder that it loads: its glob reader.
export const LOADED_MODULES = [
  'scripts/manifest.mjs',
  'scripts/manifest.constant.mjs',
  'scripts/manifest-owners.mjs',
  'scripts/manifest-owners.constant.mjs'
]

// The variable that switched the guard off until the owner removed it on
// 2026-11-25 ("if something is used to skip it, it has to be fixed",
// translated from Spanish). The guard reads no environment variable now:
// the cases launch the hook with it set to show it silences nothing.
export const RETIRED_GUARD_VARIABLE = Object.freeze({
  value: 'off',
  variable: 'ATL_WRITE_GUARD'
})

// The checkout a case writes into when its answer depends on what no
// approval covers: a scratch tree with its own `.git`, the rule files the
// cases name and no open SDD change. This checkout's own rule files are
// judged against its live `openspec/changes/`, so an open change whose
// approval lists AGENTS.md would turn such a case's ask into silence.
export const CHECKOUT_FILES = Object.freeze({
  '.claude/skills/sdd/SKILL.md': '# sdd\n',
  '.git/HEAD': 'ref: refs/heads/main\n',
  'AGENTS.md': '# AGENTS\n',
  'README.md': '# README\n',
  'scripts/verify-probe.mjs': '\n'
})
