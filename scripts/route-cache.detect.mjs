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
import {
  ALIAS_PREFIX,
  APP_HANDLER_RE,
  CACHE_HEADER,
  DYNAMIC,
  HEADER_WRITERS,
  HTTP_METHODS,
  MODULE_SUFFIXES,
  NO_STORE,
  PAGES_API_RE,
  REQUEST_STATE_MODULE,
  ROUTES_DIR,
  ROUTE_HANDLER_FILE_RE,
  SOURCE_DIR,
  STATIC,
  TEST_PATH_RE
} from './route-cache.constant.mjs'
export { ROUTE_HANDLER_FILE_RE } from './route-cache.constant.mjs'

const parse = ({ path, source }) =>
  ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)

const everyNode = ({ node }) => {
  const children = []
  ts.forEachChild(node, (child) => {
    children.push(child)
  })
  return [node, ...children.flatMap((child) => everyNode({ node: child }))]
}

const isExported = ({ statement }) =>
  (ts.getModifiers(statement) ?? []).some(
    ({ kind }) => kind === ts.SyntaxKind.ExportKeyword
  )

const exportedDeclarations = ({ file }) =>
  file.statements
    .filter(
      (statement) =>
        ts.isVariableStatement(statement) && isExported({ statement })
    )
    .flatMap(({ declarationList }) => [...declarationList.declarations])

const declaredDynamic = ({ file }) => {
  const declaration = exportedDeclarations({ file }).find(
    ({ name }) => ts.isIdentifier(name) && name.text === 'dynamic'
  )
  const value = declaration?.initializer
  return value && ts.isStringLiteral(value) ? value.text : null
}

const textOf = ({ node }) =>
  node && (ts.isStringLiteralLike(node) || ts.isIdentifier(node))
    ? node.text
    : ''

const isNoStorePair = ({ key, value }) =>
  textOf({ node: key }).toLowerCase() === CACHE_HEADER &&
  value !== undefined &&
  ts.isStringLiteralLike(value) &&
  value.text.includes(NO_STORE)

const setsNoStore = ({ file }) =>
  everyNode({ node: file }).some((node) => {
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

const isFunctionLiteral = ({ node }) =>
  node !== undefined &&
  (ts.isArrowFunction(node) || ts.isFunctionExpression(node))

const parameterRead = ({ method, parameters }) =>
  parameters.length > 0 ? `${method} takes a parameter` : null

const unreadable = ({ method }) =>
  `${method} is exported in a shape not read here`

const bindingNames = ({ name }) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) =>
        ts.isBindingElement(element)
          ? bindingNames({ name: element.name })
          : []
      )

const methodReadsOf = ({ statement }) => {
  if (ts.isExportDeclaration(statement)) {
    if (statement.isTypeOnly) return []
    if (!statement.exportClause) {
      return [unreadable({ method: 'every method' })]
    }
    return ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements
          .filter(({ name }) => HTTP_METHODS.includes(name.text))
          .map(({ name }) => unreadable({ method: name.text }))
      : []
  }
  if (!isExported({ statement })) return []
  if (ts.isFunctionDeclaration(statement)) {
    const method = statement.name?.text
    return HTTP_METHODS.includes(method)
      ? [parameterRead({ method, parameters: statement.parameters })]
      : []
  }
  if (!ts.isVariableStatement(statement)) return []
  return statement.declarationList.declarations.flatMap((declaration) =>
    bindingNames({ name: declaration.name })
      .filter((method) => HTTP_METHODS.includes(method))
      .map((method) =>
        ts.isIdentifier(declaration.name) &&
        isFunctionLiteral({ node: declaration.initializer })
          ? parameterRead({
              method,
              parameters: declaration.initializer.parameters
            })
          : unreadable({ method })
      )
  )
}

const isTypeOnlyImport = ({ node }) => {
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

const valueSpecifiers = ({ file }) =>
  everyNode({ node: file }).flatMap((node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return node.moduleSpecifier && !isTypeOnlyImport({ node })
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
      (candidate) => readText({ path: candidate }) !== null
    ) ?? null
  )
}

// The module of the app, the route itself included, through which the route
// reaches next/headers, or null when it reaches none.
const requestStateModule = ({ appDir, path, readText }) => {
  const seen = new Set()
  const visit = ({ current }) => {
    if (seen.has(current)) return null
    seen.add(current)
    const specifiers = valueSpecifiers({
      file: parse({
        path: current,
        source: readText({ path: current }) ?? ''
      })
    })
    if (specifiers.includes(REQUEST_STATE_MODULE)) return current
    // The first module found stops the walk: the rest are not read.
    return specifiers.reduce((found, specifier) => {
      if (found !== null) return found
      const next = resolveInApp({
        appDir,
        from: current,
        readText,
        specifier
      })
      return next === null ? null : visit({ current: next })
    }, null)
  }
  return visit({ current: path })
}

// What is wrong with the cache declaration of the route handler at `path`, in
// the app at `appDir`, or null when nothing is.
export const findRouteCacheGap = ({ appDir, path, readText }) => {
  const source = readText({ path })
  if (source === null) return 'Route handler could not be read'
  const file = parse({ path, source })
  const dynamic = declaredDynamic({ file })

  if (dynamic === STATIC) {
    const methodRead = file.statements
      .flatMap((statement) => methodReadsOf({ statement }))
      .find(Boolean)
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
  if (dynamic === DYNAMIC || setsNoStore({ file })) return null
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
