// ---------------------------------------------------------------------------
// The detection of the data-access rules (code-standards §6, §14 and §19),
// read by ./index.mjs and cased in ./data-access.cases.mjs:
//
//   service-calls-runner     a *.service.ts names its source and its error in
//                            one runQuery or runCall call: it throws, catches,
//                            builds an error and branches on one nowhere.
//   adapter-only-in-wrapper  in a hook or a view, an adapter a services module
//                            exports is only ever the value of an `adapter`
//                            option: the query wrapper calls it, never the
//                            hook by hand.
//   no-empty-id-fallback     an id not known yet stays undefined, and the
//                            query that needs it is passed as undefined: no
//                            `?? ''` or `|| ''` invents one.
//   seam-type-vendor-free    a lib seam's public .type.ts imports no package
//                            outside the `core` category of the dependency
//                            registry, so a caller never learns the vendor's
//                            shapes.
// ---------------------------------------------------------------------------

import {
  CATEGORY,
  collectImportSites,
  resolveEntry
} from './dependency-seam.detect.mjs'

export const DATA_ACCESS_FINDING = Object.freeze({
  ADAPTER_BY_HAND: 'adapterByHand',
  BRANCH_ON_ERROR: 'branchOnError',
  EMPTY_ID_FALLBACK: 'emptyIdFallback',
  ERROR_IN_SERVICE: 'errorInService',
  THROW_IN_SERVICE: 'throwInService',
  TRY_IN_SERVICE: 'tryInService',
  VENDOR_IN_SEAM_TYPE: 'vendorInSeamType'
})

const childNodes = (node) =>
  Object.entries(node)
    .filter(
      ([key, value]) =>
        key !== 'parent' && value !== null && typeof value === 'object'
    )
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((child) => typeof child?.type === 'string')

const someNode = ({ node, test }) =>
  test(node) ||
  childNodes(node).some((child) => someNode({ node: child, test }))

const propertyNameOf = (node) =>
  node.type === 'MemberExpression' &&
  !node.computed &&
  node.property.type === 'Identifier'
    ? node.property.name
    : null

// ---------------------------------------------------------------------------
// service-calls-runner
// ---------------------------------------------------------------------------

const ERROR_NAME = 'error'
const ERROR_CONSTRUCTORS = new Set(['AppError', 'Error'])

const namesError = (node) =>
  (node.type === 'Identifier' && node.name === ERROR_NAME) ||
  propertyNameOf(node) === ERROR_NAME

// An `if` or a `?:` whose test reads an `error` or an answer's `.error`.
export const branchesOnError = ({ node }) =>
  someNode({ node: node.test, test: namesError })

// `new AppError(…)`, `new Error(…)` or `Error(…)`: an error the service
// builds itself instead of naming it to a runner.
export const buildsError = ({ node }) =>
  node.callee?.type === 'Identifier' &&
  ERROR_CONSTRUCTORS.has(node.callee.name)

// ---------------------------------------------------------------------------
// adapter-only-in-wrapper
// ---------------------------------------------------------------------------

const SERVICES_SOURCE_RE = /(?:^|\/)services(?:\/|$)/u
const ADAPTER_NAME_RE = /^adapt[A-Z]/u
const ADAPTER_OPTION = 'adapter'

// The names a module of a services folder exports as an adapter, among the
// specifiers of one import declaration.
export const serviceAdapterSpecifiers = ({ node }) =>
  SERVICES_SOURCE_RE.test(String(node.source?.value ?? ''))
    ? node.specifiers.filter(
        (specifier) =>
          specifier.type === 'ImportSpecifier' &&
          ADAPTER_NAME_RE.test(
            specifier.imported.name ?? String(specifier.imported.value)
          )
      )
    : []

const keyNameOf = (key) =>
  key.type === 'Identifier' ? key.name : String(key.value ?? '')

// A reference that is the value of an `adapter` option: `{ adapter: adaptX }`.
export const isAdapterOption = ({ identifier }) => {
  const { parent } = identifier
  return (
    parent?.type === 'Property' &&
    parent.value === identifier &&
    !parent.computed &&
    keyNameOf(parent.key) === ADAPTER_OPTION
  )
}

// ---------------------------------------------------------------------------
// no-empty-id-fallback
// ---------------------------------------------------------------------------

const ID_NAME_RE = /(?:^id|Id|_id)$/u
const FALLBACK_OPERATORS = new Set(['??', '||'])

const valueNameOf = (node) => {
  if (node.type === 'Identifier') return node.name
  if (node.type === 'ChainExpression') return valueNameOf(node.expression)
  return propertyNameOf(node)
}

const isEmptyString = (node) =>
  (node.type === 'Literal' && node.value === '') ||
  (node.type === 'TemplateLiteral' &&
    node.expressions.length === 0 &&
    node.quasis.every(({ value }) => value.cooked === ''))

// `rowId ?? ''`, `row.owner_id || ''`, `params.id ?? ``: an empty string in
// place of an id that is not known yet.
export const isEmptyIdFallback = ({ node }) =>
  FALLBACK_OPERATORS.has(node.operator) &&
  isEmptyString(node.right) &&
  ID_NAME_RE.test(valueNameOf(node.left) ?? '')

// ---------------------------------------------------------------------------
// seam-type-vendor-free
// ---------------------------------------------------------------------------

const SEAM_TYPE_RE =
  /^apps\/[^/]+\/src\/lib\/(?:[^/]+\/)*[^/]+\.type\.ts$/u
const TEST_SEGMENT_RE = /(?:^|\/)(?:__tests__|__mocks__)\//u

// A lib seam's public type: a non-test `apps/*/src/lib/**/*.type.ts`.
export const isSeamTypePath = ({ path }) =>
  SEAM_TYPE_RE.test(path) && !TEST_SEGMENT_RE.test(path)

// Every import of a seam's public type whose package sits outside the `core`
// category: `{ category, node, source }`, in source order.
export const collectSeamTypeVendorImports = ({ index, program }) =>
  collectImportSites({ program }).flatMap(({ node, source }) => {
    const entry = resolveEntry({ index, source })
    return entry && entry.category !== CATEGORY.CORE
      ? [{ category: entry.category, node, source }]
      : []
  })
