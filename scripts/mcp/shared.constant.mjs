import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const LABEL = 'mcp-shared'

export const EXIT_PRINTED = 0

export const EXIT_FAILED = 1

export const JSON_INDENT = 2

export const ORIGIN_EXAMPLE = 'http://127.0.0.1:3710'

export const WEB_PROTOCOLS = Object.freeze(['http:', 'https:'])

export const ROOT_PATH = '/'

// Where each client keeps its user-level MCP servers, and the type of an
// entry reached over HTTP.
export const CLAUDE_HEADING =
  'Claude Code: the "mcpServers" object of ~/.claude.json'

export const CLAUDE_TYPE = 'http'

export const CODEX_HEADING = 'Codex: ~/.codex/config.toml'

export const OPENCODE_HEADING =
  'OpenCode: the "mcp" object of ~/.config/opencode/opencode.json'

export const OPENCODE_TYPE = 'remote'

export const SHARED_CAPABILITY = 'shared'

export const SHARED_ORIGIN_VARIABLE = 'ATL_MCP_SHARED_ORIGIN'

export const SHARED_FIELDS = Object.freeze([
  'name',
  'package',
  'version',
  'entry'
])

// Lower-case words joined by hyphens: a URL path segment and a TOML bare key
// as it stands.
export const SHARED_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
