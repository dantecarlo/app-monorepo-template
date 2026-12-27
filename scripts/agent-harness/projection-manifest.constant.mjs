import { CLAUDE_AGENTS_DIRECTORY } from './claude-projection.mjs'
import {
  CLAUDE_SETTINGS,
  CODEX_HOOKS,
  OPENCODE_PLUGINS_DIRECTORY
} from './hooks-projection.constant.mjs'
// Directories a generator OWNS. Everything inside is compared as a complete
// tree, so a stray file nobody renders is drift the same way a missing one is.
// A target whose outputs sit beside files this harness does not own (`.github/`
// holds workflows too) is scoped to its own subdirectory instead.
export const OWNED_DIRECTORIES = [
  { directory: CLAUDE_AGENTS_DIRECTORY, extension: '.md' },
  { directory: '.opencode/agents', extension: '.md' },
  { directory: '.codex/agents', extension: '.toml' },
  { directory: '.github/agents', extension: '.md' },
  { directory: OPENCODE_PLUGINS_DIRECTORY, extension: '.js' }
]

export const SINGLE_FILE_OUTPUTS = [
  'opencode.json',
  '.codex/config.toml',
  CODEX_HOOKS,
  CLAUDE_SETTINGS
]

export const MANIFEST_PATH = '.agents/projection-manifest.json'

export const GENERATED_BY = 'scripts/agent-harness/generate.mjs'

export const JSON_INDENT = 2
