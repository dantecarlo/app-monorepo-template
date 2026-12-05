// @ts-check
// ---------------------------------------------------------------------------
// screen-templates.detect — the two layers of a screen (decision 0004).
//
// Shared by the ESLint rules local/screen-imports-templates and
// local/template-imports-ui (./index.mjs) and their suite
// (./screen-templates.cases.mjs). Both judge an app only once it has the
// folder of the templates layer of .agents/contracts/architecture.json,
// `src/templates/`, read from disk per app, so a project with no templates
// is not judged at all.
//
//   - A screen, `src/screens/**/*.screen.tsx`, exports a component: a
//     function, `memo` or `forwardRef` of one, through its declaration,
//     `export { X }` or `export default X`. It imports nothing from
//     `@/components/`, where no template lives; every return of that
//     component is an
//     element of a template it imports (or `null`); and every element it
//     renders, render props included, is a template's, one of the screen's
//     own `components/`, `Suspense` or a fragment.
//   - A file anywhere under `src/templates/<Name>/`, its `hooks/`
//     and `models/` included, imports only: `@/components/ui/*`; its own
//     template's files; another template through its barrel, as a preset
//     builds on the base; `react`; its contract, from `@app/ui-contracts`;
//     `View`, `StyleSheet` and `Platform` of react-native, since every other
//     host primitive (the scroll, the list, the keyboard) is a ui block; the
//     layout constants of `@/helpers/layout.style`; the tokens; and any type.
//
// A test (`__tests__/`) is judged by neither rule: it renders what it needs.
// ---------------------------------------------------------------------------

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { layerById, readArchitecture } from './architecture.detect.mjs'

export const TEMPLATE_FINDING = Object.freeze({
  SCREEN_ELEMENT: 'screenElement',
  SCREEN_IMPORTS_COMPONENT: 'screenImportsComponent',
  SCREEN_WITHOUT_COMPONENT: 'screenWithoutComponent',
  SCREEN_WITHOUT_TEMPLATE: 'screenWithoutTemplate',
  TEMPLATE_IMPORT: 'templateImport'
})

// The folder of the templates layer, read from this repository's layer
// contract; a contract with no templates layer fails the load.
const TEMPLATES_LAYER = 'templates'
const TEMPLATES_LAYER_FOLDER = layerById({
  contract: readArchitecture({
    root: fileURLToPath(new URL('..', import.meta.url))
  }),
  id: TEMPLATES_LAYER
})?.folder
if (!TEMPLATES_LAYER_FOLDER) {
  throw new Error(
    'screen-templates: .agents/contracts/architecture.json names no templates layer'
  )
}
const escapeRegExp = (text) =>
  text.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&')
const TEMPLATES_PATTERN = escapeRegExp(TEMPLATES_LAYER_FOLDER)

const TEMPLATES_FOLDER = `src/${TEMPLATES_LAYER_FOLDER}`
const MISSING_DIRECTORY = 'ENOENT'
const APP_RE = /^(?<app>apps\/[^/]+)\/src\//u
const SCREEN_RE =
  /^(?!.*\/__tests__\/)apps\/[^/]+\/src\/(?<folder>screens(?:\/.+)?)\/[^/]+\.screen\.tsx$/u
const TEMPLATE_FILE_RE = new RegExp(
  String.raw`^apps\/[^/]+\/src\/${TEMPLATES_PATTERN}\/(?<template>[^/]+)\/(?!(?:.*\/)?__tests__\/).+\.tsx?$`,
  'u'
)
const UI_SOURCE_RE = /^@\/components\/ui(?:\/|$)/u
const COMPONENTS_SOURCE_RE = /^@\/components(?:\/|$)/u
const TEMPLATES_PREFIX = `@/${TEMPLATES_LAYER_FOLDER}/`
// Another template, by its barrel only: never one of its files.
const TEMPLATE_BARREL_RE = new RegExp(
  String.raw`^@\/${TEMPLATES_PATTERN}\/[^/]+$`,
  'u'
)

// What a template may import besides ui blocks and its own files.
const TEMPLATE_SOURCES = new Set([
  '@/helpers/layout.style',
  '@app/tokens',
  '@app/ui-contracts',
  'react'
])
const LAYOUT_PACKAGE = 'react-native'
const LAYOUT_NAMES = new Set(['Platform', 'StyleSheet', 'View'])

// What a screen may render besides template elements and its own
// components: React's own wrappers, imported from react.
const REACT_PACKAGE = 'react'
const REACT_ELEMENTS = new Set(['Fragment', 'Suspense'])
// The wrappers a component may be exported through.
const COMPONENT_WRAPPERS = new Set(['forwardRef', 'memo'])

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

// The alias prefix of a screen's own components: `@/screens/About/components/`
// for `apps/web/src/screens/About/About.screen.tsx`.
const ownComponentsPrefixOf = ({ path }) =>
  `@/${SCREEN_RE.exec(path)?.groups?.folder}/components/`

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

const importedNameOf = (specifier) =>
  specifier.imported.type === 'Identifier'
    ? specifier.imported.name
    : specifier.imported.value

const isAllowedLayoutImport = (statement) =>
  statement.type === 'ImportDeclaration' &&
  statement.specifiers.length > 0 &&
  statement.specifiers.every(
    (specifier) =>
      specifier.type === 'ImportSpecifier' &&
      (specifier.importKind === 'type' ||
        LAYOUT_NAMES.has(importedNameOf(specifier)))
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
// The components a screen file exports
// ---------------------------------------------------------------------------

const isFunction = (node) =>
  node?.type === 'ArrowFunctionExpression' ||
  node?.type === 'FunctionExpression' ||
  node?.type === 'FunctionDeclaration'

// The top-level value each local name of the file is bound to: a variable's
// initializer, or a function declaration itself.
const topLevelValues = ({ program }) => {
  const values = new Map()
  for (const statement of program.body) {
    const declaration =
      statement.type === 'ExportNamedDeclaration' ||
      statement.type === 'ExportDefaultDeclaration'
        ? statement.declaration
        : statement
    if (declaration?.type === 'FunctionDeclaration' && declaration.id) {
      values.set(declaration.id.name, declaration)
    }
    if (declaration?.type === 'VariableDeclaration') {
      for (const declarator of declaration.declarations) {
        if (declarator.id.type === 'Identifier' && declarator.init) {
          values.set(declarator.id.name, declarator.init)
        }
      }
    }
  }
  return values
}

const calleeNameOf = (callee) => {
  if (callee.type === 'Identifier') return callee.name
  if (callee.type === 'MemberExpression' && !callee.computed) {
    return callee.property.name
  }
  return null
}

// The function a value is, through `memo`, `forwardRef` and local names; or
// null when it is none.
const componentOf = ({ node, values, seen = new Set() }) => {
  if (isFunction(node)) return node
  if (node?.type === 'Identifier') {
    if (seen.has(node.name)) return null
    seen.add(node.name)
    return componentOf({ node: values.get(node.name), seen, values })
  }
  if (
    node?.type === 'CallExpression' &&
    COMPONENT_WRAPPERS.has(calleeNameOf(node.callee))
  ) {
    return componentOf({ node: node.arguments[0], seen, values })
  }
  return null
}

// The values a file exports, its re-exports of another module aside.
const exportedValues = ({ program, values }) =>
  program.body.flatMap((statement) => {
    if (statement.type === 'ExportDefaultDeclaration') {
      return [statement.declaration]
    }
    if (statement.type !== 'ExportNamedDeclaration') return []
    if (statement.exportKind === 'type' || statement.source) return []
    if (statement.declaration?.type === 'FunctionDeclaration') {
      return [statement.declaration]
    }
    if (statement.declaration?.type === 'VariableDeclaration') {
      return statement.declaration.declarations.map(
        (declarator) => declarator.init
      )
    }
    return statement.specifiers
      .filter((specifier) => specifier.exportKind !== 'type')
      .map(
        (specifier) => values.get(specifier.local.name) ?? specifier.local
      )
  })

// The components a screen file exports, each once.
const exportedComponents = ({ program }) => {
  const values = topLevelValues({ program })
  return [
    ...new Set(
      exportedValues({ program, values })
        .map((node) => componentOf({ node, values }))
        .filter(Boolean)
    )
  ]
}

// ---------------------------------------------------------------------------
// What a screen renders
// ---------------------------------------------------------------------------

// The local names a file binds to the imports whose source passes `accepts`.
const bindingsOf = ({ accepts, program }) =>
  new Set(
    program.body
      .filter(
        (statement) =>
          statement.type === 'ImportDeclaration' &&
          statement.importKind !== 'type' &&
          accepts(String(statement.source.value))
      )
      .flatMap((statement) =>
        statement.specifiers
          .filter((specifier) => specifier.importKind !== 'type')
          .map((specifier) => specifier.local.name)
      )
  )

// The local names of React's own wrappers: `Suspense` imported from react,
// or the namespace a `React.Suspense` starts with.
const reactBindingsOf = ({ program }) => {
  const names = new Set()
  for (const statement of program.body) {
    if (
      statement.type !== 'ImportDeclaration' ||
      statement.source.value !== REACT_PACKAGE ||
      statement.importKind === 'type'
    ) {
      continue
    }
    for (const specifier of statement.specifiers) {
      if (specifier.type !== 'ImportSpecifier') {
        names.add(specifier.local.name)
      } else if (REACT_ELEMENTS.has(importedNameOf(specifier))) {
        names.add(specifier.local.name)
      }
    }
  }
  return names
}

// The identifier a JSX element name starts with: `Root` of `<Root>`,
// `ScreenTemplate` of `<ScreenTemplate.Root>`.
const rootNameOf = (name) => {
  if (name.type === 'JSXIdentifier') return name.name
  if (name.type === 'JSXMemberExpression') return rootNameOf(name.object)
  return null
}

const nameText = (name) => {
  if (name.type === 'JSXIdentifier') return name.name
  if (name.type === 'JSXMemberExpression') {
    return `${nameText(name.object)}.${name.property.name}`
  }
  return `${name.namespace.name}:${name.name.name}`
}

// Whether an element's name is React's own wrapper: `<Suspense>`, or
// `<React.Suspense>` through a namespace import.
const isReactElement = ({ name, react }) => {
  if (name.type === 'JSXIdentifier') return react.has(name.name)
  return (
    name.type === 'JSXMemberExpression' &&
    name.object.type === 'JSXIdentifier' &&
    react.has(name.object.name) &&
    REACT_ELEMENTS.has(name.property.name)
  )
}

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

// Every JSX element under a node, nested functions included: a render prop's
// elements are the screen's too.
const elementsUnder = (root) => {
  const elements = []
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return
    if (node.type === 'JSXElement') elements.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (key === 'parent') continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value.type === 'string') visit(value)
    }
  }
  visit(root)
  return elements
}

const isNull = (node) => node?.type === 'Literal' && node.value === null

// The findings of a screen: its imports of a component that is not a
// template, a file with no component, each return of a component that is
// not a template element, and each element a screen may not render.
export const collectScreenViolations = ({ path, program }) => {
  const componentImports = importsOf({ program })
    .filter((statement) =>
      COMPONENTS_SOURCE_RE.test(statement.source.value)
    )
    .map((statement) => ({
      kind: TEMPLATE_FINDING.SCREEN_IMPORTS_COMPONENT,
      node: statement,
      source: statement.source.value
    }))
  const components = exportedComponents({ program })
  if (components.length === 0) {
    return [
      ...componentImports,
      {
        kind: TEMPLATE_FINDING.SCREEN_WITHOUT_COMPONENT,
        node: program,
        source: ''
      }
    ]
  }
  const templates = bindingsOf({
    accepts: (source) => source.startsWith(TEMPLATES_PREFIX),
    program
  })
  const ownPrefix = ownComponentsPrefixOf({ path })
  const own = bindingsOf({
    accepts: (source) => source.startsWith(ownPrefix),
    program
  })
  const react = reactBindingsOf({ program })
  const isTemplateElement = (node) =>
    node?.type === 'JSXElement' &&
    templates.has(rootNameOf(node.openingElement.name))
  const bareReturns = components
    .flatMap(returnedOf)
    .filter((node) => !isNull(node) && !isTemplateElement(node))
  const reported = new Set(bareReturns)
  const strayElements = components
    .flatMap(elementsUnder)
    .filter((node) => !reported.has(node))
    .filter(({ openingElement: { name } }) => {
      const root = rootNameOf(name)
      if (templates.has(root) || own.has(root)) return false
      return !isReactElement({ name, react })
    })
  return [
    ...componentImports,
    ...bareReturns.map((node) => ({
      kind: TEMPLATE_FINDING.SCREEN_WITHOUT_TEMPLATE,
      node: node ?? program,
      source: ''
    })),
    ...strayElements.map((node) => ({
      kind: TEMPLATE_FINDING.SCREEN_ELEMENT,
      node,
      source: nameText(node.openingElement.name)
    }))
  ]
}
