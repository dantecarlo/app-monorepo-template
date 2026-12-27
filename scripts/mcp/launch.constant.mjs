import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { AREAS } from '../mcp-docs.detect.mjs'
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const LABEL = 'mcp-launch'

export const AREA_VARIABLE = 'ATL_MCP_AREA'

// The owner, 2026-11-25 (translated from Spanish): "Change to pnpm i".
export const INSTALL_COMMAND = 'pnpm install'

export const CHECK_COMMAND = 'pnpm verify:mcp-docs'

export const AREA_SEPARATOR = ','

// The word that starts no catalog server, besides the areas themselves.
export const NO_AREA = 'none'

export const KNOWN_AREAS = [...AREAS, NO_AREA]

export const EXIT_HELD = 0

export const EXIT_FAILED = 1

// process.argv: the node binary, this file, then the server's name.
export const NAME_AT = 2

export const REAPER_ENTRY = 'scripts/agent-harness/reaper/reap.mjs'

export const SWEEP_STAMP = 'atl-mcp-launch-sweep.stamp'

export const SWEEP_LOCK = 'atl-mcp-launch-sweep.lock'

export const SWEEP_BOUND_MS = 5000

export const SWEEP_LOCK_MARGIN_MS = 5000

export const SWEEP_LOCK_STALE_MS = SWEEP_BOUND_MS + SWEEP_LOCK_MARGIN_MS

export const SWEEP_EVERY_MS = 600_000

export const MS_PER_SECOND = 1000

export const EXIT_SWEPT = 0

// A sweep lock holds its holder's pid on the first line (takeLock's own),
// then its token: the time the lock was taken and a uuid.
export const TAKEN_AT = /^\d+\n(\d+):/u

export const SWEEP_OUTCOME = Object.freeze({
  FAILED: 'failed',
  FRESH: 'fresh',
  HELD: 'held',
  SWEPT: 'swept',
  TIMED_OUT: 'timed-out'
})
