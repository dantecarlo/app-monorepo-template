// ---------------------------------------------------------------------------
// How a gate reads the source of an app: the syntax tree of a file, every
// node of it, the file of the app an import names, and the value a name stands
// for. The detectors of verify-security-static share it. `readText` answers null for a path it
// cannot read, so a caller may read the disk or a planted tree.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import ts from 'typescript'

import {
  ALIAS_PREFIX,
  MODULE_SUFFIXES,
  SOURCE_DIR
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
        ? [{ exported: '*', local: namedBindings.name.text, specifier }]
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

const withoutWrapper = ({ node }) =>
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isParenthesizedExpression(node)
    ? withoutWrapper({ node: node.expression })
    : node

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

/**
 * The expression a value stands for, with the file it is written in: a
 * constant of the file, one the app exports from another file, or a member of
 * an object of either. Null for anything it cannot follow, a name the file
 * declares twice included.
 */
export const valueOf = ({ appDir, file, node, readText }) => {
  const value = withoutWrapper({ node })
  if (ts.isPropertyAccessExpression(value)) {
    const owner = valueOf({ appDir, file, node: value.expression, readText })
    if (owner === null || !ts.isObjectLiteralExpression(owner.node)) return null
    const member = effectiveValue({ key: value.name.text, object: owner.node })
    return member === null
      ? null
      : valueOf({ appDir, file: owner.file, node: member, readText })
  }
  if (!ts.isIdentifier(value)) return { file, node: value }

  const declared = everyNode({ node: file }).filter(
    (candidate) =>
      ts.isVariableDeclaration(candidate) &&
      candidate.name.getText() === value.text
  )
  if (declared.length > 0) {
    const [{ initializer, parent }] = declared
    return declared.length === 1 &&
      initializer !== undefined &&
      isConst({ statement: { declarationList: parent } })
      ? valueOf({ appDir, file, node: initializer, readText })
      : null
  }

  const imported = importsOf({ file }).find(({ local }) => local === value.text)
  const path =
    imported === undefined
      ? null
      : resolveInApp({
          appDir,
          from: file.fileName,
          readText,
          specifier: imported.specifier
        })
  if (path === null) return null
  const source = parseSource({ path, source: readText({ path }) })
  const target = source.statements
    .filter((statement) => isExported({ statement }))
    .flatMap((statement) => declarationsOf({ statement }))
    .find(({ name }) => name.getText() === imported.exported)
  return target?.initializer === undefined
    ? null
    : valueOf({ appDir, file: source, node: target.initializer, readText })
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
