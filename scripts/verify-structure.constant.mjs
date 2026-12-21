import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const BLOCK_RULE = Object.freeze({
  BARREL: 'block-barrel-missing',
  CASING: 'block-casing',
  ENTRY: 'block-entry-missing',
  HELPER: 'block-helper'
})
