// ---------------------------------------------------------------------------
// The plan of a selection (MANIFEST-05): `pnpm prune:plan` names what a
// selection removes and changes nothing. Run on this repository.
//
// Run: node --test scripts/prune-plan.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'

import { gitFreeEnv } from './git-free-env.mjs'
import {
  prunedFilesOf,
  readRepositoryFile,
  REPO_ROOT,
  REPOSITORY_MANIFEST
} from './prune-boundary.repository.mjs'

const PLAN = join(REPO_ROOT, 'scripts', 'prune-plan.mjs')
const PRESET = 'mobile-only'
const REGISTRY = '.agents/contracts/dependencies.json'
const GATES = '.agents/contracts/gates.json'
const MAP = 'docs/maps/global-map.md'
const GATED_CAPABILITY = 'sdd'
const LINE_BREAK = '\n'

const runPlan = ({ args }) =>
  spawnSync(process.execPath, [PLAN, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: gitFreeEnv()
  })

const treeState = () =>
  execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: gitFreeEnv()
  })

const unchosenOf = ({ preset }) => {
  const { capabilities } = REPOSITORY_MANIFEST.presets.find(
    ({ id }) => id === preset
  )
  return REPOSITORY_MANIFEST.capabilities
    .map(({ id }) => id)
    .filter((id) => !capabilities.includes(id))
}

test('the plan of a preset lists what its unchosen capabilities take and changes nothing', () => {
  const unchosen = unchosenOf({ preset: PRESET })
  const before = treeState()
  const { status, stdout } = runPlan({ args: [PRESET] })
  const lines = stdout.split(LINE_BREAK).map((line) => line.trim())

  assert.equal(status, 0)
  for (const capabilityId of unchosen) {
    const [file] = prunedFilesOf({ capabilityId })
    assert.ok(
      lines.includes(file),
      `${capabilityId}: ${file} is not listed`
    )
  }
  assert.ok(
    lines.some((line) =>
      new RegExp(`^${MAP}:\\d+-\\d+ i18n\\+web-next$`, 'u').test(line)
    ),
    'a region of two choices is not listed'
  )
  const entry = JSON.parse(
    readRepositoryFile({ path: REGISTRY })
  ).packages.find(({ owner }) => unchosen.includes(owner))
  assert.ok(
    lines.includes(`${entry.name} (${entry.owner})`),
    `${entry.name} is not listed`
  )
  assert.equal(treeState(), before)

  // A list of capabilities to keep: the gate steps of the one left out.
  const kept = REPOSITORY_MANIFEST.capabilities
    .map(({ id }) => id)
    .filter((id) => id !== GATED_CAPABILITY)
  const step = JSON.parse(readRepositoryFile({ path: GATES })).steps.find(
    ({ capability }) => capability === GATED_CAPABILITY
  )
  const listed = runPlan({ args: kept })
    .stdout.split(LINE_BREAK)
    .map((line) => line.trim())
  assert.ok(
    listed.includes(`${step.id} (${GATED_CAPABILITY})`),
    `${step.id} is not listed`
  )
  assert.equal(treeState(), before)
})

test('a choice that is neither a preset nor a capability is refused', () => {
  const { status, stderr } = runPlan({ args: ['web-nex'] })

  assert.equal(status, 1)
  assert.match(stderr, /web-nex/u)
})
