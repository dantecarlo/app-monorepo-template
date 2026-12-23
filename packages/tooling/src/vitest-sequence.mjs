// ---------------------------------------------------------------------------
// vitest-sequence — the shuffled order every workspace's suite runs under.
//
// The seed comes from the commit, so the same tree draws the same order and a
// new commit draws a new one. `VITEST_SEQUENCE_SEED` picks an order by hand.
//
// The seed fixes the order of the tests INSIDE each file. It does not fix the
// file order: vitest shuffles the glob result, and that result comes back in a
// different order on consecutive runs of the same tree. Each file runs in its
// own module registry (`isolate`, on by default), so the coupling a shuffle
// surfaces is the coupling between tests of one file.
//
// A checkout that resolves no commit sha throws here, and vitest fails to load
// the config. A suite that runs in file order reports the same green as a
// shuffled one.
// ---------------------------------------------------------------------------

import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EMPTY_TEXT } from './text.constant.mjs'
import {
  COMMIT_SEED_SOURCE,
  COMMIT_SHA,
  COMMIT_SHA_COMMAND,
  COMMIT_SHA_STDIO,
  HEX_RADIX,
  notACommitShaError,
  notAnIntegerError,
  PACKAGE_JSON,
  replayNotice,
  SEED_ENV_VAR,
  SEED_HEX_DIGITS,
  TEXT_ENCODING
} from './vitest-sequence.constant.mjs'
export {
  replayNotice,
  SEED_ENV_VAR
} from './vitest-sequence.constant.mjs'

export const seedFromCommitSha = ({ sha }) => {
  if (!COMMIT_SHA.test(sha)) {
    throw new Error(notACommitShaError({ sha }))
  }
  return parseInt(sha.slice(0, SEED_HEX_DIGITS), HEX_RADIX)
}

export const resolveSeed = ({ env, sha }) => {
  const override = env[SEED_ENV_VAR]
  if (override === undefined || override.trim() === EMPTY_TEXT) {
    return { seed: seedFromCommitSha({ sha }), source: COMMIT_SEED_SOURCE }
  }

  const seed = Number(override)
  if (!Number.isSafeInteger(seed)) {
    throw new Error(notAnIntegerError({ override }))
  }
  return { seed, source: SEED_ENV_VAR }
}

export const workspaceName = ({ packageDir }) =>
  JSON.parse(readFileSync(join(packageDir, PACKAGE_JSON), TEXT_ENCODING)).name

export const readCommitSha = () => {
  try {
    return execSync(COMMIT_SHA_COMMAND, {
      encoding: TEXT_ENCODING,
      stdio: COMMIT_SHA_STDIO
    }).trim()
  } catch {
    return EMPTY_TEXT
  }
}

// The `sequence` block each workspace's vitest.config.ts spreads in. It prints
// before returning, so the seed is on screen ahead of the run.
export const testSequence = ({ packageDir }) => {
  const { seed, source } = resolveSeed({
    env: process.env,
    sha: readCommitSha()
  })

  console.log(
    replayNotice({
      seed,
      source,
      workspace: workspaceName({ packageDir })
    })
  )

  return { seed, shuffle: true }
}
