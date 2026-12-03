// @ts-check
// ---------------------------------------------------------------------------
// screen-templates.detect — the two layers of a screen (decision 0004).
//
// Shared by the ESLint rules local/screen-imports-templates and
// local/template-imports-ui (./index.mjs) and their suite
// (./screen-templates.cases.mjs). Both judge an app only once it has a
// `src/components/templates/` folder, read from disk per app, so a project
// with no templates is not judged at all.
//
//   - A screen, `src/screens/**/*.screen.tsx`, imports nothing from
//     `@/components/ui/`, and every JSX its exported component returns is an
//     element of a template it imports from `@/components/templates/`
//     (or `null`).
//   - A template file, under `src/components/templates/<Name>/`, imports
//     only: `@/components/ui/*`; its own template's files; another template
//     through its barrel, as a preset builds on the base; `react`; its
//     contract, from `@app/ui-contracts`; the layout primitives of
//     react-native no ui block wraps; the layout constants of
//     `@/helpers/layout.style`; the tokens; and any type.
//
// A test (`__tests__/`) is judged by neither rule: it renders what it needs.
// ---------------------------------------------------------------------------

import { readdirSync } from 'node:fs'
import { join } from 'node:path'

export const TEMPLATE_FINDING = Object.freeze({
  SCREEN_IMPORTS_UI: 'screenImportsUi',
  SCREEN_WITHOUT_TEMPLATE: 'screenWithoutTemplate',
  TEMPLATE_IMPORT: 'templateImport'
})

const TEMPLATES_FOLDER = 'src/components/templates'
const MISSING_DIRECTORY = 'ENOENT'
const APP_RE = /^(?<app>apps\/[^/]+)\/src\//u
const SCREEN_RE =
  /^apps\/[^/]+\/src\/screens\/(?!.*\/__tests__\/).+\.screen\.tsx$/u
const TEMPLATE_FILE_RE =
  /^apps\/[^/]+\/src\/components\/templates\/(?<template>[^/]+)\/(?!__tests__\/)[^/]+\.tsx?$/u
const UI_SOURCE_RE = /^@\/components\/ui(?:\/|$)/u
const TEMPLATES_PREFIX = '@/components/templates/'
// Another template, by its barrel only: never one of its files.
const TEMPLATE_BARREL_RE = /^@\/components\/templates\/[^/]+$/u

// What a template may import besides ui blocks and its own files.
const TEMPLATE_SOURCES = new Set([
  '@/helpers/layout.style',
  '@app/tokens',
  '@app/ui-contracts',
  'react'
])
const LAYOUT_PACKAGE = 'react-native'
const LAYOUT_NAMES = new Set([
  'KeyboardAvoidingView',
  'Platform',
  'ScrollView',
  'StyleSheet',
  'View'
])

// ---------------------------------------------------------------------------
// Whether an app has templates, read from disk
// ---------------------------------------------------------------------------

// A reader of whether each app under `root` has a templates folder, which
// reads each app once. Any read error but a missing folder throws, so a
// broken read never passes every screen silently.
export const createTemplatesReader = ({ root }) => {
  const cache = new Map()
  return (appDir) => {
    if (!cache.has(appDir)) {
      try {
        readdirSync(join(root, appDir, TEMPLATES_FOLDER))
        cache.set(appDir, true)
      } catch (error) {
        if (error?.code !== MISSING_DIRECTORY) throw error
        cache.set(appDir, false)
      }
    }
    return cache.get(appDir)
  }
}

export const appOf = ({ path }) => APP_RE.exec(path)?.groups?.app ?? null

export const isScreenFile = ({ path }) => SCREEN_RE.test(path)

export const templateOf = ({ path }) =>
  TEMPLATE_FILE_RE.exec(path)?.groups?.template ?? null

// ---------------------------------------------------------------------------
// Imports
// ---------------------------------------------------------------------------

const importsOf = ({ program }) =>
  program.body.filter(
    (statement) =>
      (statement.type === 'ImportDeclaration' ||
        statement.type === 'ExportNamedDeclaration' ||
        statement.type === 'ExportAllDeclaration') &&
      statement.source
  )

const isTypeOnly = (statement) =>
  statement.importKind === 'type' ||
  statement.exportKind === 'type' ||
  (statement.specifiers?.length > 0 &&
    statement.specifiers.every(
      (specifier) =>
        specifier.importKind === 'type' || specifier.exportKind === 'type'
    ))

const isAllowedLayoutImport = (statement) =>
  statement.type === 'ImportDeclaration' &&
  statement.specifiers.length > 0 &&
  statement.specifiers.every(
    (specifier) =>
      specifier.type === 'ImportSpecifier' &&
      LAYOUT_NAMES.has(
        specifier.imported.type === 'Identifier'
          ? specifier.imported.name
          : specifier.imported.value
      )
  )

const isAllowedTemplateImport = ({ statement, template }) => {
  const source = statement.source.value
  if (isTypeOnly(statement)) return true
  if (UI_SOURCE_RE.test(source)) return true
  if (source.startsWith(`${TEMPLATES_PREFIX}${template}/`)) return true
  if (TEMPLATE_BARREL_RE.test(source)) return true
  if (TEMPLATE_SOURCES.has(source)) return true
  if (source === LAYOUT_PACKAGE) return isAllowedLayoutImport(statement)
  return false
}

// The imports of a template file that reach past ui and its own parts.
export const collectTemplateViolations = ({ program, template }) =>
  importsOf({ program })
    .filter(
      (statement) => !isAllowedTemplateImport({ statement, template })
    )
    .map((statement) => ({
      kind: TEMPLATE_FINDING.TEMPLATE_IMPORT,
      node: statement,
      source: statement.source.value
    }))

// ---------------------------------------------------------------------------
// What a screen renders
// ---------------------------------------------------------------------------

// The local names a file binds to an import of a template.
const templateBindings = ({ program }) =>
  new Set(
    program.body
      .filter(
        (statement) =>
          statement.type === 'ImportDeclaration' &&
          statement.importKind !== 'type' &&
          String(statement.source.value).startsWith(TEMPLATES_PREFIX)
      )
      .flatMap((statement) =>
        statement.specifiers.map((specifier) => specifier.local.name)
      )
  )

// The identifier a JSX element name starts with: `Root` of `<Root>`,
// `InfoTemplate` of `<InfoTemplate.Section>`.
const rootNameOf = (name) => {
  if (name.type === 'JSXIdentifier') return name.name
  if (name.type === 'JSXMemberExpression') return rootNameOf(name.object)
  return null
}

const isFunction = (node) =>
  node?.type === 'ArrowFunctionExpression' ||
  node?.type === 'FunctionExpression' ||
  node?.type === 'FunctionDeclaration'

// Every expression a function returns, its own `return`s only: a nested
// function's returns are not the component's.
const returnedOf = (fn) => {
  if (fn.body.type !== 'BlockStatement') return [fn.body]
  const returned = []
  const visit = (node) => {
    if (!node || typeof node.type !== 'string' || isFunction(node)) return
    if (node.type === 'ReturnStatement') {
      returned.push(node.argument)
      return
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'parent') continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value.type === 'string') visit(value)
    }
  }
  fn.body.body.forEach(visit)
  return returned
}

// The components a screen file exports.
const exportedComponents = ({ program }) =>
  program.body.flatMap((statement) => {
    const declaration =
      statement.type === 'ExportNamedDeclaration' ||
      statement.type === 'ExportDefaultDeclaration'
        ? statement.declaration
        : null
    if (!declaration) return []
    if (isFunction(declaration)) return [declaration]
    if (declaration.type !== 'VariableDeclaration') return []
    return declaration.declarations
      .map((declarator) => declarator.init)
      .filter(isFunction)
  })

const isTemplateElement = ({ bindings, node }) =>
  node?.type === 'JSXElement' &&
  bindings.has(rootNameOf(node.openingElement.name))

const isNull = (node) => node?.type === 'Literal' && node.value === null

// The ui imports of a screen, and each return of its exported component that
// is not a template element.
export const collectScreenViolations = ({ program }) => {
  const uiImports = importsOf({ program })
    .filter((statement) => UI_SOURCE_RE.test(statement.source.value))
    .map((statement) => ({
      kind: TEMPLATE_FINDING.SCREEN_IMPORTS_UI,
      node: statement,
      source: statement.source.value
    }))
  const bindings = templateBindings({ program })
  const bareReturns = exportedComponents({ program })
    .flatMap(returnedOf)
    .filter(
      (node) => !isNull(node) && !isTemplateElement({ bindings, node })
    )
    .map((node) => ({
      kind: TEMPLATE_FINDING.SCREEN_WITHOUT_TEMPLATE,
      node: node ?? program,
      source: ''
    }))
  return [...uiImports, ...bareReturns]
}
