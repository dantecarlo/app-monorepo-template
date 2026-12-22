// ---------------------------------------------------------------------------
// How a gate reads the source of an app: the syntax tree of a file, every
// node of it, the file an import names, and the value a name stands for. The
// detectors of verify-security-static and of verify-no-force share it.
// `readText` answers null for a path, relative to the repository root, that it
// cannot read, so a caller may read the disk or a planted tree.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import ts from 'typescript'

import {
  ALIAS_PREFIX,
  EXPORT_CONDITIONS,
  FREEZE_CALL,
  MODULE_SUFFIXES,
  NAMESPACE_EXPORT,
  PACKAGE_ALIAS_PREFIX,
  PACKAGE_SPECIFIER,
  SOURCE_DIR,
  WORKSPACE_PATH
} from './app-source.constant.mjs'

// The JSDoc tree is not built: no reader here uses it, and TypeScript 6.0.3
// never returns from a JSDoc that ends in `@tag-` and its closing mark.
export const parseSource = ({ path, source }) =>
  ts.createSourceFile(
    path,
    source,
    {
      jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
      languageVersion: ts.ScriptTarget.Latest
    },
    true
  )

export const everyNode = ({ node }) => {
  const children = []
  ts.forEachChild(node, (child) => {
    children.push(child)
  })
  return [node, ...children.flatMap((child) => everyNode({ node: child }))]
}

// The file of the app at `appDir` that `specifier` names when `from` imports
// it, through the `@/` alias or a relative path; null for a package or a
// module that is not there.
export const resolveInApp = ({ appDir, from, readText, specifier }) => {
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

export const workspaceOf = ({ path }) => WORKSPACE_PATH.exec(path)?.[0] ?? null

// The file a package of the workspace exports under `specifier`
// (`@app/core`, `@app/tooling/process-tree`), read from the `exports` of its
// package.json; null for any other package.
const resolveInPackage = ({ readText, specifier }) => {
  const { folder, name, subpath } =
    PACKAGE_SPECIFIER.exec(specifier)?.groups ?? {}
  if (name === undefined) return null
  const root = `packages/${folder}`
  const manifest = JSON.parse(readText({ path: `${root}/package.json` }) ?? '{}')
  if (manifest.name !== name) return null
  const entry =
    manifest.exports?.[subpath === undefined ? '.' : `./${subpath}`] ?? null
  const target =
    entry === null || typeof entry === 'string'
      ? entry
      : EXPORT_CONDITIONS.map((condition) => entry[condition]).find(Boolean)
  return target ? posix.join(root, target) : null
}

// The file `specifier` names when `from` imports it: one of its own app, one
// of its own package through `#src/`, or one a package of the workspace
// exports. Null for a module of another origin.
const resolveModule = ({ appDir, from, readText, specifier }) => {
  const workspace = workspaceOf({ path: from })
  return specifier.startsWith(PACKAGE_ALIAS_PREFIX) && workspace !== null
    ? resolveInApp({
        appDir: workspace,
        from,
        readText,
        specifier: `${ALIAS_PREFIX}${specifier.slice(PACKAGE_ALIAS_PREFIX.length)}`
      })
    : (resolveInApp({ appDir, from, readText, specifier }) ??
        resolveInPackage({ readText, specifier }))
}

/** Every name the file imports: `{ exported, local, specifier }`, `exported`
 * being `default` or `*` for a default or a namespace import. */
export const importsOf = ({ file }) =>
  file.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
    const specifier = statement.moduleSpecifier.text
    const { name, namedBindings } = statement.importClause ?? {}
    const named =
      namedBindings === undefined || ts.isNamespaceImport(namedBindings)
        ? []
        : namedBindings.elements.map((element) => ({
            exported: (element.propertyName ?? element.name).text,
            local: element.name.text,
            specifier
          }))
    return [
      ...(name === undefined
        ? []
        : [{ exported: 'default', local: name.text, specifier }]),
      ...(namedBindings !== undefined && ts.isNamespaceImport(namedBindings)
        ? [
            {
              exported: NAMESPACE_EXPORT,
              local: namedBindings.name.text,
              specifier
            }
          ]
        : []),
      ...named
    ]
  })

export const declarationsOf = ({ statement }) =>
  ts.isVariableStatement(statement)
    ? [...statement.declarationList.declarations]
    : []

export const isConst = ({ statement }) =>
  Boolean(statement.declarationList.flags & ts.NodeFlags.Const)

export const isExported = ({ statement }) =>
  (ts.getModifiers(statement) ?? []).some(
    ({ kind }) => kind === ts.SyntaxKind.ExportKeyword
  )

const isFrozen = ({ node }) =>
  ts.isCallExpression(node) &&
  node.expression.getText() === FREEZE_CALL &&
  node.arguments.length === 1

// What a type assertion, a pair of parentheses or `Object.freeze` holds.
export const withoutWrapper = ({ node }) => {
  if (isFrozen({ node })) return withoutWrapper({ node: node.arguments[0] })
  return ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
    ? withoutWrapper({ node: node.expression })
    : node
}

/**
 * The value of `key` in an object literal, or null when none is sure: the key
 * is missing, or a spread or a computed key written after it may replace it.
 * A method is its own value.
 */
export const effectiveValue = ({ key, object }) => {
  const properties = [...object.properties]
  const at = properties.findLastIndex(({ name }) => name?.text === key)
  const mayChange = properties
    .slice(at + 1)
    .some(
      (property) =>
        ts.isSpreadAssignment(property) ||
        ts.isComputedPropertyName(property.name)
    )
  if (at === -1 || mayChange) return null
  const property = properties[at]
  if (ts.isShorthandPropertyAssignment(property)) return property.name
  if (ts.isMethodDeclaration(property)) return property
  return ts.isPropertyAssignment(property) ? property.initializer : null
}

const boundNames = ({ name }) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) =>
        ts.isBindingElement(element) ? boundNames({ name: element.name }) : []
      )

// The `const` that declares `name` where `node` stands: the one of the
// nearest scope that has the name. Null when that scope binds it in a way no
// reader can follow: a parameter, a `let`, a destructuring, a function.
// Undefined when no scope of the file binds it.
const constOf = ({ name, node }) => {
  const scope = node.parent
  if (scope === undefined) return undefined
  const statements = scope.statements ?? []
  const declared = statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) =>
      declarationsOf({ statement }).map((declaration) => ({
        declaration,
        statement
      }))
    )
    .find(({ declaration }) =>
      boundNames({ name: declaration.name }).includes(name)
    )
  if (declared !== undefined) {
    const { declaration, statement } = declared
    return ts.isIdentifier(declaration.name) && isConst({ statement })
      ? declaration
      : null
  }
  const isBoundOtherwise = [
    ...(scope.parameters ?? []),
    ...(scope.initializer?.declarations ?? []),
    ...(scope.variableDeclaration ? [scope.variableDeclaration] : []),
    ...statements.filter(
      (statement) =>
        ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)
    )
  ].some(
    (binding) =>
      binding.name !== undefined &&
      boundNames({ name: binding.name }).includes(name)
  )
  return isBoundOtherwise ? null : constOf({ name, node: scope })
}

// The value the file at `path` exports as `name`, through every re-export.
const exportedValue = ({ name, path, seen, ...within }) => {
  const step = `${path}*${name}`
  if (seen.includes(step)) return null
  const { readText } = within
  const file = parseSource({ path, source: readText({ path }) ?? '' })
  const next = { ...within, seen: [...seen, step] }
  const declared = file.statements
    .filter((statement) => isExported({ statement }))
    .flatMap((statement) => declarationsOf({ statement }))
    .find((declaration) => declaration.name.getText() === name)
  if (declared !== undefined) {
    return declared.initializer === undefined
      ? null
      : valueOf({ ...next, file, node: declared.initializer })
  }
  return file.statements
    .filter(ts.isExportDeclaration)
    .flatMap(({ exportClause, moduleSpecifier }) => {
      const specifier = moduleSpecifier?.text
      if (exportClause === undefined) return [{ exported: name, specifier }]
      return ts.isNamedExports(exportClause)
        ? exportClause.elements
            .filter((element) => element.name.text === name)
            .map((element) => ({
              exported: (element.propertyName ?? element.name).text,
              local: element.propertyName ?? element.name,
              specifier
            }))
        : []
    })
    .reduce((found, { exported, local, specifier }) => {
      if (found !== null) return found
      if (specifier === undefined) {
        return valueOf({ ...next, file, node: local })
      }
      const source = resolveModule({ ...within, from: path, specifier })
      return source === null
        ? null
        : exportedValue({ ...next, name: exported, path: source })
    }, null)
}

/**
 * The expression a value stands for, with the file it is written in: a
 * constant of the file, found in the nearest scope that declares it, one
 * another file of the repository exports, or a member of an object of either.
 * Null for anything it cannot follow, such as a parameter or a `let`.
 *
 * `seen` holds the declarations a value came through, so constants that name
 * each other end as one it cannot follow.
 */
export const valueOf = ({ appDir, file, node, readText, seen = [] }) => {
  const within = { appDir, readText, seen }
  const value = withoutWrapper({ node })
  const importedValue = ({ local, name }) => {
    const imported = importsOf({ file }).find((entry) => entry.local === local)
    const isNamespace = imported?.exported === NAMESPACE_EXPORT
    if (imported === undefined || isNamespace !== (name !== undefined)) {
      return null
    }
    const path = resolveModule({
      appDir,
      from: file.fileName,
      readText,
      specifier: imported.specifier
    })
    return path === null
      ? null
      : exportedValue({ ...within, name: name ?? imported.exported, path })
  }

  if (ts.isPropertyAccessExpression(value)) {
    const ofNamespace = ts.isIdentifier(value.expression)
      ? importedValue({ local: value.expression.text, name: value.name.text })
      : null
    if (ofNamespace !== null) return ofNamespace
    const owner = valueOf({ ...within, file, node: value.expression })
    if (owner === null || !ts.isObjectLiteralExpression(owner.node)) return null
    const member = effectiveValue({ key: value.name.text, object: owner.node })
    return member === null
      ? null
      : valueOf({ ...within, file: owner.file, node: member })
  }
  if (!ts.isIdentifier(value)) return { file, node: value }

  const declaration = constOf({ name: value.text, node: value })
  if (declaration === undefined) return importedValue({ local: value.text })
  const step = `${file.fileName}@${declaration?.pos}`
  return declaration?.initializer === undefined || seen.includes(step)
    ? null
    : valueOf({
        ...within,
        file,
        node: declaration.initializer,
        seen: [...seen, step]
      })
}

/**
 * What a function returns: its expression body, or the expression of each of
 * its own returns, those of a function inside it left out. An empty return is
 * undefined in the list, and a body with none returns nothing.
 */
export const returnsOf = ({ node }) => {
  if (!ts.isBlock(node.body)) return [node.body]
  const visit = ({ current }) => {
    if (ts.isReturnStatement(current)) return [current.expression]
    if (current !== node.body && ts.isFunctionLike(current)) return []
    const children = []
    ts.forEachChild(current, (child) => {
      children.push(child)
    })
    return children.flatMap((child) => visit({ current: child }))
  }
  return visit({ current: node.body })
}

export const isFunction = ({ node }) =>
  ts.isArrowFunction(node) ||
  ts.isFunctionExpression(node) ||
  ts.isMethodDeclaration(node)
