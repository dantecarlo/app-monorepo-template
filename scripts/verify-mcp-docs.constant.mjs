import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { MCP_CONFIG_PATH } from './mcp-docs.detect.mjs'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const RUN_UPDATER = 'run `pnpm mcp:docs`'

export const SOURCES = `the catalog and ${MCP_CONFIG_PATH}`

// What a row must agree on: its label, the server's field, the row's field.
export const COMPARED = [
  ['package', 'packageName', 'packageName'],
  ['capability', 'capability', 'capability'],
  ['pinned version', 'version', 'version'],
  ['command', 'commandLine', 'command']
]
