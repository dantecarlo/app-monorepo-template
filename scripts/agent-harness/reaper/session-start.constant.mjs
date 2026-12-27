import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const OWN_ROOT = resolve(HERE, '..', '..', '..')

export const LABEL = 'reap'

export const MCP_LABEL = 'mcp-check'

export const MS_PER_SECOND = 1000

// The reaper ends itself at its bound; this margin is the hook's own last
// word past it, well inside the 15 s hook timeout.
export const MARGIN_MS = 1000

// The reaper's bound when its contract does not load: the one the committed
// contract holds, so the check is bounded even then.
export const FALLBACK_BOUND_SECONDS = 8

export const HUNG_CHECK =
  `${MCP_LABEL}: the session-start MCP check outlasted the hook's budget, ` +
  'so the reaper did not run; the session goes on'

export const EXIT_OK = 0

export const SESSION_ARGV = Object.freeze(['--kill', '--quiet'])
