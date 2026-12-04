// ---------------------------------------------------------------------------
// type-errors — each snippet compiled as a file of a package, under its
// tsconfig and with the TypeScript it resolves. The package is a scratch
// folder under this package's node_modules, so it resolves the TypeScript
// this package declares.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { typeErrorsOf } from '../type-errors.mjs'

const SCRATCH_PREFIX = 'type-errors-'

const TSCONFIG = {
  compilerOptions: {
    lib: ['ES2022'],
    module: 'ESNext',
    moduleResolution: 'Bundler',
    noEmit: true,
    strict: true,
    target: 'ES2022',
    types: []
  },
  include: ['src']
}

const NODE_MODULES = fileURLToPath(
  new URL('../../node_modules/', import.meta.url)
)

const packageDir = mkdtempSync(join(NODE_MODULES, SCRATCH_PREFIX))
mkdirSync(join(packageDir, 'src'))
writeFileSync(join(packageDir, 'tsconfig.json'), JSON.stringify(TSCONFIG))
writeFileSync(
  join(packageDir, 'src', 'color.ts'),
  "export type ColorType = 'blue' | 'red'\n"
)

after(() => rmSync(packageDir, { recursive: true }))

const IMPORT_COLOR = "import type { ColorType } from './color'\n"

test("a snippet that compiles under the package's tsconfig has no errors", () => {
  const errors = typeErrorsOf({
    packageDir,
    snippets: {
      listed: `${IMPORT_COLOR}export const color: ColorType = 'red'`
    }
  })

  assert.deepEqual(errors, { listed: [] })
})

test("a snippet that does not compile carries the compiler's message", () => {
  const errors = typeErrorsOf({
    packageDir,
    snippets: {
      outside: `${IMPORT_COLOR}export const color: ColorType = 'green'`
    }
  })

  assert.equal(errors.outside.length, 1)
  assert.match(errors.outside[0], /"green"/u)
})

test('each snippet carries only its own errors', () => {
  const errors = typeErrorsOf({
    packageDir,
    snippets: {
      broken: 'export const count: number = "one"',
      fine: 'export const count: number = 1'
    }
  })

  assert.equal(errors.broken.length, 1)
  assert.deepEqual(errors.fine, [])
})

test('the package tsconfig governs the compile: strict mode is on', () => {
  const errors = typeErrorsOf({
    packageDir,
    snippets: { implicitAny: 'export const twice = (value) => value' }
  })

  assert.equal(errors.implicitAny.length, 1)
  assert.match(errors.implicitAny[0], /implicitly has an 'any' type/u)
})

test('a package path with relative steps names the same package', () => {
  const errors = typeErrorsOf({
    packageDir: relative(process.cwd(), join(packageDir, 'src', '..')),
    snippets: {
      listed: `${IMPORT_COLOR}export const color: ColorType = 'blue'`
    }
  })

  assert.deepEqual(errors, { listed: [] })
})
