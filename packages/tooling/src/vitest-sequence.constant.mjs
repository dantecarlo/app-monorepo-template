export const SEED_ENV_VAR = 'VITEST_SEQUENCE_SEED'

// 12 hex digits is 48 bits: a distinct seed per commit, inside the integer
// range a JS number represents exactly.
export const SEED_HEX_DIGITS = 12

export const HEX_RADIX = 16

// A sha1 checkout reports 40 hex digits, a sha256 checkout 64.
export const COMMIT_SHA = /^[0-9a-f]{40,64}$/

// Where the seed came from when no override names it.
export const COMMIT_SEED_SOURCE = 'the commit'

export const PACKAGE_JSON = 'package.json'
export const TEXT_ENCODING = 'utf8'

// git's own output is read; its input and its errors are not.
export const COMMIT_SHA_STDIO = ['ignore', 'pipe', 'ignore']

// The error of a commit sha that is not one, and of a seed that is no integer.
export const notACommitShaError = ({ sha }) =>
  `vitest-sequence: \`git rev-parse HEAD\` produced ${JSON.stringify(sha)}, which is not a commit sha. The suite takes its order from the commit, so it does not run here. Set ${SEED_ENV_VAR} to pick an order by hand.`

export const notAnIntegerError = ({ override }) =>
  `vitest-sequence: ${SEED_ENV_VAR}=${JSON.stringify(override)} is not an integer.`

// The line each workspace prints before its suite runs.
export const replayNotice = ({ seed, source, workspace }) =>
  `vitest-sequence: ${workspace} runs shuffled — seed ${seed}, from ${source}. Replay with: ${SEED_ENV_VAR}=${seed} pnpm --filter ${workspace} test — same order within each file; the file order is redrawn every run.`

// The command that prints the checked-out commit's sha.
export const COMMIT_SHA_COMMAND = 'git rev-parse HEAD'
