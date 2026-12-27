import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const PACKAGE_FILE = 'package.json'

export const UPDATERS_FILE = '.agents/contracts/updaters.json'

// Where an updater runs: in the scheduled CI workflow, on a person's
// machine, or both.
export const PLACES = Object.freeze(['ci', 'local'])

export const UPDATER_KEYS = Object.freeze([
  'command',
  'id',
  'network',
  'proposal',
  'runsIn',
  'secrets',
  'verify',
  'writes'
])

export const REGISTRY_KEYS = Object.freeze(['$comment', 'updaters'])

export const NAME_KEYS = Object.freeze(['network', 'secrets'])

export const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

export const SCRIPT_COMMAND = /^pnpm (?<script>\S+)$/u

export const WILDCARD = /[*?[\]{}!]/u

// Repository-relative, written with forward slashes: no leading slash or
// backslash, no drive letter, no `..` segment, no backslash anywhere.
export const LEAVES_REPOSITORY = /^\/|^[a-zA-Z]:|(?:^|\/)\.\.(?:\/|$)|\\/u
