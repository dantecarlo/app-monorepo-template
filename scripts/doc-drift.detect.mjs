// ---------------------------------------------------------------------------
// Shared detection for report-doc-drift (DOCDRIFT-01). Not a report: it says
// which Markdown files are docs in scope and reads their anchor, the same
// `> **Governs:**` and `> **Verified against the code:**` lines a living
// spec holds, with the reader and the judging the specs use
// (spec-drift.detect.mjs), so a doc and a spec are measured one way.
// ---------------------------------------------------------------------------

import {
  collectDrift,
  DRIFT_KIND,
  readSpecAnchor
} from './spec-drift.detect.mjs'

export { DRIFT_KIND }

const DOCS_ROOT = 'docs/'
const MARKDOWN = '.md'
// What under docs/ is not verified against the code: audits are dated
// snapshots, an ADR records a decision at its date and is superseded, never
// edited, and the screen map template is a file a project fills in.
const OUTSIDE = Object.freeze([
  'docs/audits/',
  'docs/decisions/',
  'docs/maps/screen-map.template.md'
])

// Whether a repository-relative path (forward slashes) is a doc of the
// scope: a Markdown file under docs/ that none of OUTSIDE names.
export const inDocScope = ({ path }) =>
  path.startsWith(DOCS_ROOT) &&
  path.endsWith(MARKDOWN) &&
  !OUTSIDE.some((outside) => path.startsWith(outside))

// The governed paths of a doc, in the order its Governs lines name them,
// and the commit its Verified line names, or null.
export const readDocAnchor = ({ text }) => readSpecAnchor({ text })

// One finding per doc that is behind its code or cannot be measured.
export const collectDocDrift = ({ measured }) => collectDrift({ measured })
