// @ts-check
// ---------------------------------------------------------------------------
// The registry of the documentation generators that scripts/docs-generate.mjs
// runs (TMPL-07). A generator is `{ id, document, generate({ root }) }`:
// `generate` returns `{ blocks, findings }`, its blocks keyed
// `<id>/<name>`, written between the markers of `document`. A new generator
// is one entry here.
// ---------------------------------------------------------------------------

import { screenTemplatesGenerator } from './screen-templates.mjs'

export const GENERATORS = Object.freeze([screenTemplatesGenerator])
