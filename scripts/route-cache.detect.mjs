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
// A route handler declares its cache by `export const dynamic` with the literal
// 'force-dynamic' or 'force-static', which Next.js reads in the file, or by a
// `Cache-Control` header holding `no-store`: a property of the `headers` it
// answers with, of a `new Headers(…)`, or of a `set` / `append` call. The
// header, its value and the whole object may each be a constant, of the file
// or of another one. 'force-static' is refused on a route that reads the
// request: an exported method that takes a parameter, a method exported in a
// shape this file cannot read, or an import of `next/headers`, direct or
// through the value imports the route reaches inside its own app.
// ---------------------------------------------------------------------------

import ts from 'typescript'

import {
  everyNode,
  parseSource,
  resolveInApp,
  valueOf
} from './app-source.mjs'
import {
  APP_HANDLER_RE,
  CACHE_HEADER,
  DYNAMIC,
  HEADER_WRITERS,
  HEADERS_CLASS,
  HEADERS_KEY,
  HTTP_METHODS,
  NO_STORE,
  PAGES_API_RE,
  REQUEST_STATE_MODULE,
  ROUTES_DIR,
  ROUTE_HANDLER_FILE_RE,
  STATIC,
  TEST_PATH_RE
} from './route-cache.constant.mjs'
export { ROUTE_HANDLER_FILE_RE } from './route-cache.constant.mjs'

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

// Whether the route answers with a no-store header. A name, a value and a
// whole headers object are followed to the constant that holds them, in the
// file or in another of the app.
const setsNoStore = ({ appDir, file: route, readText }) => {
  const follow = ({ file, node }) =>
    node === undefined ? null : valueOf({ appDir, file, node, readText })

  const textOf = ({ file, node }) => {
    const value = follow({ file, node })
    return value !== null && ts.isStringLiteralLike(value.node)
      ? value.node.text
      : ''
  }

  // A property is named by itself, or by what stands in its brackets.
  const nameOf = ({ file, name }) =>
    ts.isComputedPropertyName(name)
      ? textOf({ file, node: name.expression })
      : name.text

  const isNoStore = ({ name, value }) =>
    name.toLowerCase() === CACHE_HEADER && value.includes(NO_STORE)

  const holdsNoStore = ({ file, node }) => {
    const object = follow({ file, node })
    return (
      object !== null &&
      ts.isObjectLiteralExpression(object.node) &&
      object.node.properties.some((property) =>
        ts.isSpreadAssignment(property)
          ? holdsNoStore({ file: object.file, node: property.expression })
          : ts.isPropertyAssignment(property) &&
            isNoStore({
              name: nameOf({ file: object.file, name: property.name }),
              value: textOf({ file: object.file, node: property.initializer })
            })
      )
    )
  }

  return everyNode({ node: route }).some((node) => {
    if (ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node)) {
      return (
        node.name.text === HEADERS_KEY &&
        holdsNoStore({ file: route, node: node.initializer ?? node.name })
      )
    }
    if (ts.isNewExpression(node)) {
      return (
        node.expression.getText() === HEADERS_CLASS &&
        holdsNoStore({ file: route, node: node.arguments?.[0] })
      )
    }
    return (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      HEADER_WRITERS.includes(node.expression.name.text) &&
      isNoStore({
        name: textOf({ file: route, node: node.arguments[0] }),
        value: textOf({ file: route, node: node.arguments[1] })
      })
    )
  })
}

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

// The module of the app, the route itself included, through which the route
// reaches next/headers, or null when it reaches none.
const requestStateModule = ({ appDir, path, readText }) => {
  const seen = new Set()
  const visit = ({ current }) => {
    if (seen.has(current)) return null
    seen.add(current)
    const specifiers = valueSpecifiers({
      file: parseSource({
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
  const file = parseSource({ path, source })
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
  if (dynamic === DYNAMIC || setsNoStore({ appDir, file, readText })) return null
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
