import { resolve } from 'node:path'
export const REPO_ROOT = resolve(import.meta.dirname, '..')

export const MANIFEST_FILE = 'template.manifest.json'

export const SPEC_ROOT = 'openspec/specs/'

export const REGISTRY_KIND = 'registry-'

export const ALIASED_IMPORT = /import \{ \w+ as (\w+) \}/u

export const LINE_BREAK = /\r?\n/u

export const NEWLINE = '\n'

export const POSIX_SEPARATOR = '/'
