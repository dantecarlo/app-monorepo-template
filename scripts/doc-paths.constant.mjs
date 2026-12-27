export const DOCS_ROOT = 'docs/'

// A repository path, with an optional `:line` or `:from-to`.
export const CITATION =
  /^(?<path>[\w.@-][\w.@/-]*?)(?::(?<from>\d+)(?:-(?<to>\d+))?)?$/u

export const BACKTICKED = /`(?<token>[^`\n]+)`/gu

export const FENCE = /^\s*(?:`{3,}|~{3,})/u

export const SKILL_FILE = /^\.claude\/skills\/[^/]+\/SKILL\.md$/u

export const SPEC_FILE = /^openspec\/specs\/.+\/spec\.md$/u

// What is history or a snapshot, and is never read: an audit, an ADR, an
// archived change.
export const OUTSIDE = Object.freeze(['docs/audits/', 'docs/decisions/'])

export const ROOT_DOCS = Object.freeze(['AGENTS.md', 'README.md'])
