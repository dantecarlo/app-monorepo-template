export const FRONTMATTER_DELIMITER = '---\n'

export const SOURCE_SUFFIX = '.agent.md'

// The schema is CLOSED: exactly these keys, no more, no fewer. An unknown key
// is a hard failure naming the field — never a warning, never a best-effort
// render.
export const REQUIRED_FIELDS = ['description', 'model', 'name', 'tools']

// A deliberately tiny reader for the only YAML shapes these sources use:
// `key: value` and `key: >` followed by an indented folded block. Pulling in a
// full YAML parser to read four keys would add a dependency the harness has to
// trust, and this refuses anything it does not recognize instead of guessing.
export const FIELD_RE = /^([a-z][a-zA-Z0-9_-]*):[ \t]*(.*)$/

export const FOLD_MARKERS = ['>', '|']

export const INDENTED_RE = /^\s+\S/
