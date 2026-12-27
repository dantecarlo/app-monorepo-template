export const MAX_GLOB_MATCHES = 64

export const GLOB_MODE = Object.freeze({
  bash: 'bash',
  findName: 'find-name',
  findPath: 'find-path',
  manifest: 'manifest'
})

export const ANY = { any: true }

export const STAR = { star: true }

export const GLOBSTAR = { globstar: true }

// A wildcard that starts a segment never matches a leading dot in Bash.
export const ANY_NO_DOT = { any: true, noDot: true }

export const STAR_NO_DOT = { noDot: true, star: true }

// `**/`: either nothing, or any folders and their `/`; the walk may jump
// over the three tokens it is read as.
export const SKIP_FOLDERS = { skip: 3 }

export const DOT = '.'

export const SEPARATOR = '/'

export const ESCAPE = '\\'

// A pattern names a .git only when its own last segment could be one: a
// recursive pattern meets `**/.git/**` through any `.git` folder below it.
export const GIT_GLOBS = ['**/.git']

// What hasGlob reads: an escape and the character it escapes, or a
// wildcard; a `[` counts only when a `]` closes it.
export const GLOB_SPECIAL = /\\[\s\S]?|[*?[]/gu
