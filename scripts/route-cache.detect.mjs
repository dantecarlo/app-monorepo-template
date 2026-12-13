// ---------------------------------------------------------------------------
// Classifier for check 46 of verify-security-static. Not a gate on its own:
// it exports pure functions over the files and the `readText` the caller
// gives it, and verify-security-static.mjs reports their result.
//
// A server route of a next app is an App Router handler (`route.<ext>` under
// an `app/` folder, with or without `src/`) or a Pages Router API file. Only
// a handler under the app's `src/app` is judged; any other server route
// fails as not judged, and an app with no server route at all fails too:
// the check never passes on nothing.
//
// A route handler declares its cache in its own file: `export const dynamic`
// with the literal 'force-dynamic' or 'force-static', or a Cache-Control value
// holding `no-store`, written as the value of a `Cache-Control` property or of
// a `set` / `append` call. 'force-static' is refused on a route that reads the
// request: an exported method that takes a parameter, a method exported in a
// shape this file cannot read, or an import of `next/headers`, direct or
// through the value imports the route reaches inside its own app.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import ts from 'typescript'

export const ROUTE_HANDLER_FILE_RE = /^route\.[cm]?[jt]sx?$/

const ROUTES_DIR = 'src/app'
// A server route of a next app, by its path inside the app: an App Router
// handler or a Pages Router API file, with or without src/.
const APP_HANDLER_RE = /^(src\/)?app\/(.*\/)?route\.[cm]?[jt]sx?$/
const PAGES_API_RE = /^(src\/)?pages\/api\/.*\.[cm]?[jt]sx?$/
const TEST_PATH_RE =
  /(^|\/)(__tests__|__mocks__)\/|\.(test|spec)\.[cm]?[jt]sx?$/

const HTTP_METHODS = [
  'DELETE',
  'GET',
  'HEAD',
  'OPTIONS',
  'PATCH',
  'POST',
  'PUT'
]
const REQUEST_STATE_MODULE = 'next/headers'
const ALIAS_PREFIX = '@/'
const SOURCE_DIR = 'src'
const MODULE_SUFFIXES = [
  '',
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs',
  '/index.ts',
  '/index.tsx',
  '/index.js'
]
const CACHE_HEADER = 'cache-control'
const NO_STORE = 'no-store'
const HEADER_WRITERS = ['append', 'set']
const STATIC = 'force-static'
const DYNAMIC = 'force-dynamic'

const parse = ({ path, source }) =>
  ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)

const everyNode = (node) => {
  const children = []
  node.forEachChild((child) => {
    children.push(child)
  })
  return [node, ...children.flatMap(everyNode)]
}

const isExported = (statement) =>
  (ts.getModifiers(statement) ?? []).some(
    ({ kind }) => kind === ts.SyntaxKind.ExportKeyword
  )

const exportedDeclarations = (file) =>
  file.statements
    .filter(
      (statement) =>
        ts.isVariableStatement(statement) && isExported(statement)
    )
    .flatMap(({ declarationList }) => [...declarationList.declarations])

const declaredDynamic = (file) => {
  const declaration = exportedDeclarations(file).find(
    ({ name }) => ts.isIdentifier(name) && name.text === 'dynamic'
  )
  const value = declaration?.initializer
  return value && ts.isStringLiteral(value) ? value.text : null
}

const textOf = (node) =>
  node && (ts.isStringLiteralLike(node) || ts.isIdentifier(node))
    ? node.text
    : ''

const isNoStorePair = ({ key, value }) =>
  textOf(key).toLowerCase() === CACHE_HEADER &&
  value !== undefined &&
  ts.isStringLiteralLike(value) &&
  value.text.includes(NO_STORE)

const setsNoStore = (file) =>
  everyNode(file).some((node) => {
    if (ts.isPropertyAssignment(node)) {
      return isNoStorePair({ key: node.name, value: node.initializer })
    }
    return (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      HEADER_WRITERS.includes(node.expression.name.text) &&
      isNoStorePair({ key: node.arguments[0], value: node.arguments[1] })
    )
  })

const isFunctionLiteral = (node) =>
  node !== undefined &&
  (ts.isArrowFunction(node) || ts.isFunctionExpression(node))

const parameterRead = ({ method, parameters }) =>
  parameters.length > 0 ? `${method} takes a parameter` : null

const unreadable = (method) =>
  `${method} is exported in a shape not read here`

const bindingNames = (name) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) =>
        ts.isBindingElement(element) ? bindingNames(element.name) : []
      )

const methodReadsOf = (statement) => {
  if (ts.isExportDeclaration(statement)) {
    if (statement.isTypeOnly) return []
    if (!statement.exportClause) return [unreadable('every method')]
    return ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements
          .filter(({ name }) => HTTP_METHODS.includes(name.text))
          .map(({ name }) => unreadable(name.text))
      : []
  }
  if (!isExported(statement)) return []
  if (ts.isFunctionDeclaration(statement)) {
    const method = statement.name?.text
    return HTTP_METHODS.includes(method)
      ? [parameterRead({ method, parameters: statement.parameters })]
      : []
  }
  if (!ts.isVariableStatement(statement)) return []
  return statement.declarationList.declarations.flatMap((declaration) =>
    bindingNames(declaration.name)
      .filter((method) => HTTP_METHODS.includes(method))
      .map((method) =>
        ts.isIdentifier(declaration.name) &&
        isFunctionLiteral(declaration.initializer)
          ? parameterRead({
              method,
              parameters: declaration.initializer.parameters
            })
          : unreadable(method)
      )
  )
}

const isTypeOnlyImport = (node) => {
  if (ts.isExportDeclaration(node)) return node.isTypeOnly
  const clause = node.importClause
  if (!clause) return false
  if (clause.isTypeOnly) return true
  const bindings = clause.namedBindings
  return (
    !clause.name &&
    bindings !== undefined &&
    ts.isNamedImports(bindings) &&
    bindings.elements.length > 0 &&
    bindings.elements.every(({ isTypeOnly }) => isTypeOnly)
  )
}

const valueSpecifiers = (file) =>
  everyNode(file).flatMap((node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return node.moduleSpecifier && !isTypeOnlyImport(node)
        ? [node.moduleSpecifier.text]
        : []
    }
    return ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteralLike(node.arguments[0])
      ? [node.arguments[0].text]
      : []
  })

const resolveInApp = ({ appDir, from, readText, specifier }) => {
  const bases = [
    specifier.startsWith(ALIAS_PREFIX)
      ? posix.join(appDir, SOURCE_DIR, specifier.slice(ALIAS_PREFIX.length))
      : null,
    specifier.startsWith('.')
      ? posix.join(posix.dirname(from), specifier)
      : null
  ]
  const base = bases.find((candidate) => candidate !== null) ?? null
  if (base === null) return null
  return (
    MODULE_SUFFIXES.map((suffix) => `${base}${suffix}`).find(
      (candidate) => readText(candidate) !== null
    ) ?? null
  )
}

// The module of the app, the route itself included, through which the route
// reaches next/headers, or null when it reaches none.
const requestStateModule = ({ appDir, path, readText }) => {
  const seen = new Set()
  const visit = (current) => {
    if (seen.has(current)) return null
    seen.add(current)
    const specifiers = valueSpecifiers(
      parse({ path: current, source: readText(current) ?? '' })
    )
    if (specifiers.includes(REQUEST_STATE_MODULE)) return current
    for (const specifier of specifiers) {
      const next = resolveInApp({
        appDir,
        from: current,
        readText,
        specifier
      })
      const found = next === null ? null : visit(next)
      if (found !== null) return found
    }
    return null
  }
  return visit(path)
}

// What is wrong with the cache declaration of the route handler at `path`, in
// the app at `appDir`, or null when nothing is.
export const findRouteCacheGap = ({ appDir, path, readText }) => {
  const source = readText(path)
  if (source === null) return 'Route handler could not be read'
  const file = parse({ path, source })
  const dynamic = declaredDynamic(file)

  if (dynamic === STATIC) {
    const methodRead = file.statements.flatMap(methodReadsOf).find(Boolean)
    const through = requestStateModule({ appDir, path, readText })
    const read =
      methodRead ??
      (through === null
        ? null
        : `${through} imports ${REQUEST_STATE_MODULE}`)
    return read === null
      ? null
      : `'${STATIC}' on a route that reads the request: ${read}. ` +
          `Declare dynamic = '${DYNAMIC}'.`
  }
  if (dynamic === DYNAMIC || setsNoStore(file)) return null
  return (
    `Route handler declares no cache. Add export const dynamic = ` +
    `'${DYNAMIC}' or set Cache-Control: ${NO_STORE}; '${STATIC}' only on a ` +
    `route that reads nothing of the request.`
  )
}

const isServerRoute = ({ inApp }) => {
  const name = inApp.slice(inApp.lastIndexOf('/') + 1)
  return (
    (ROUTE_HANDLER_FILE_RE.test(name) && APP_HANDLER_RE.test(inApp)) ||
    (PAGES_API_RE.test(inApp) && !TEST_PATH_RE.test(inApp))
  )
}

// Judges every server route of the next app at `appDir`, given every file
// of the app (`files`, repo-relative, the build folders left out) and a
// `readText` that answers null for a path it cannot read. Returns the
// failures, the passes and how many server routes it found and judged.
export const judgeRouteCache = ({ appDir, files, readText }) => {
  const routesDir = `${appDir}/${ROUTES_DIR}`
  const serverRoutes = files
    .filter((file) => file.startsWith(`${appDir}/`))
    .filter((file) =>
      isServerRoute({ inApp: file.slice(appDir.length + 1) })
    )
    .map((file) => ({
      file,
      isJudged:
        file.startsWith(`${routesDir}/`) &&
        ROUTE_HANDLER_FILE_RE.test(file.slice(file.lastIndexOf('/') + 1))
    }))
  const judged = serverRoutes.filter(({ isJudged }) => isJudged)

  const failures = serverRoutes
    .filter(({ isJudged }) => !isJudged)
    .map(({ file }) => ({
      detail: `Server route not judged: it is not a route handler under ${ROUTES_DIR}`,
      file
    }))
  if (serverRoutes.length === 0) {
    failures.push({
      detail:
        'No route handler found — the cache declaration cannot be checked, ' +
        'and a check that finds nothing does not pass',
      file: routesDir
    })
  }

  const passes = []
  judged.forEach(({ file }) => {
    const gap = findRouteCacheGap({ appDir, path: file, readText })
    if (gap === null) {
      passes.push({ detail: `${file}: declares its cache` })
    } else {
      failures.push({ detail: gap, file })
    }
  })

  return {
    failures,
    passes,
    routes: { found: serverRoutes.length, judged: judged.length }
  }
}
