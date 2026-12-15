import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const LABEL = 'mcp-measure'

export const WINDOWS = 'win32'

export const LISTERS = Object.freeze({
  posix: 'POSIX (ps)',
  windows: 'Windows (Get-CimInstance Win32_Process)'
})

export const LISTING_BOUND_MS = 20_000

export const EXIT_REPORTED = 0

export const EXIT_UNREADABLE = 1

export const BYTES_PER_KIB = 1024

export const BYTES_PER_MIB = BYTES_PER_KIB * BYTES_PER_KIB

export const MB_DECIMALS = 1

export const SESSION_NAMES = Object.freeze(['claude', 'codex', 'opencode'])

export const LAUNCHER_SCRIPT = /(?:^|\/)scripts\/mcp\/launch\.mjs$/iu

export const NODE_EXE = /(?:^|\/)node(?:js)?(?:\.exe)?$/iu

export const EXE_SUFFIX = /\.exe$/iu

export const ELECTRON_TYPE = /(?:^|\s)--type=/u

export const LAUNCH_PREFIX = 'launch:'

export const DIRECT_PREFIX = 'direct:'
