export const DOCS_ROOT = 'docs/'

export const MARKDOWN = '.md'

// What under docs/ is not verified against the code: audits are dated
// snapshots, an ADR records a decision at its date and is superseded, never
// edited, and the screen map template is a file a project fills in.
export const OUTSIDE = Object.freeze([
  'docs/audits/',
  'docs/decisions/',
  'docs/maps/screen-map.template.md'
])
