import { TREE_SPAWN_OPTIONS } from '@app/tooling/process-tree'
export const PORT = 3000

export const BASE_URL = `http://localhost:${PORT}`

export const MAX_RETRIES = 30

export const RETRY_INTERVAL_MS = 1000

// The root layout writes data-theme on <html>; a Next error page does not.
export const KNOWN_MARKER = 'data-theme='

export const START_ARGS = ['--filter', '@app/web', 'start']

export const SERVER_OPTIONS = { ...TREE_SPAWN_OPTIONS, stdio: ['ignore', 'inherit', 'inherit'] }
