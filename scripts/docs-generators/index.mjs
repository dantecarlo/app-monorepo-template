// @ts-check
// ---------------------------------------------------------------------------
// The registry of the documentation generators that scripts/docs-generate.mjs
// runs (TMPL-07, DOCDRIFT-05). A generator is
// `{ id, documents, generate({ root }) }`:
// `generate` returns `{ blocks, findings }`, its blocks keyed
// `<id>/<name>`, each written between the markers of whichever of its
// `documents` holds them. A new generator
// is one entry here.
// ---------------------------------------------------------------------------

import {
  agentsGenerator,
  gateStepsGenerator,
  skillsGenerator
} from './inventories.mjs'
import { layersGenerator } from './layers.mjs'
import { screenTemplatesGenerator } from './screen-templates.mjs'

export const docGenerators = Object.freeze([
  screenTemplatesGenerator,
  layersGenerator,
  skillsGenerator,
  agentsGenerator,
  gateStepsGenerator
])

