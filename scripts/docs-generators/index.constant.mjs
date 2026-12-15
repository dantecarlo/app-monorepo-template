import { screenTemplatesGenerator } from './screen-templates.mjs'
import { layersGenerator } from './layers.mjs'
import {
  skillsGenerator,
  agentsGenerator,
  gateStepsGenerator
} from './inventories.mjs'
export const GENERATORS = Object.freeze([
  screenTemplatesGenerator,
  layersGenerator,
  skillsGenerator,
  agentsGenerator,
  gateStepsGenerator
])
