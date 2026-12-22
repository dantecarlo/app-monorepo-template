// ---------------------------------------------------------------------------
// Classifier for check 40 of verify-security-static. Not a gate on its own:
// it exports a pure function over a path and the `readText` the caller gives
// it, and verify-security-static.mjs reports its result.
//
// A middleware holds the origin lock when a request the origin guard does not
// trust is answered 403 before anything else can return. The check reads the
// code, so a `403` in a comment or a string counts for nothing, and it fails
// closed: a middleware written in a shape it cannot follow is a finding that
// names the shape it reads.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import ts from 'typescript'

import { everyNode, parseSource, resolveInApp } from './app-source.mjs'
import {
  FORBIDDEN_STATUS,
  GUARD_CALL,
  GUARD_NAME,
  ORIGIN_LOCK_GAP,
  RESPONSE_CLASSES,
  STATUS_KEY,
  TRUSTED_KEY
} from './origin-lock.constant.mjs'

const importsOf = ({ file }) =>
  file.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
    const bindings = statement.importClause?.namedBindings
    return bindings !== undefined && ts.isNamedImports(bindings)
      ? bindings.elements.map(({ name, propertyName }) => ({
          exported: (propertyName ?? name).text,
          local: name.text,
          specifier: statement.moduleSpecifier.text
        }))
      : []
  })

const isGuardCall = ({ node }) =>
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  node.expression.expression.getText() === GUARD_NAME &&
  node.expression.name.text === GUARD_CALL

const declarationsOf = ({ statement }) =>
  ts.isVariableStatement(statement)
    ? [...statement.declarationList.declarations]
    : []

const isConst = ({ statement }) =>
  Boolean(statement.declarationList.flags & ts.NodeFlags.Const)

const isExported = ({ statement }) =>
  (ts.getModifiers(statement) ?? []).some(
    ({ kind }) => kind === ts.SyntaxKind.ExportKeyword
  )

// What a `const` that keeps the guard's answer is read by afterwards:
// `const { trusted } = …`, renamed or not, or `const origin = …`, read as
// `origin.trusted`. Null for any other statement, and for an answer with a
// default, which would trust a request the guard says nothing about.
const trustedNameOf = ({ statement }) => {
  const declaration = declarationsOf({ statement }).find(
    ({ initializer }) =>
      initializer !== undefined && isGuardCall({ node: initializer })
  )
  if (declaration === undefined || !isConst({ statement })) return null
  if (ts.isIdentifier(declaration.name)) {
    return `${declaration.name.text}.${TRUSTED_KEY}`
  }
  const element = [...declaration.name.elements].find(
    (entry) =>
      ts.isBindingElement(entry) &&
      (entry.propertyName ?? entry.name).getText() === TRUSTED_KEY &&
      entry.initializer === undefined
  )
  return element?.name.getText() ?? null
}

const withoutWrapper = ({ node }) =>
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isParenthesizedExpression(node)
    ? withoutWrapper({ node: node.expression })
    : node

/**
 * The expression a value stands for, with the file it is written in: a
 * constant of the file, one the app exports from another file, or a member of
 * an object of either. Null for anything it cannot follow, a name the file
 * declares twice included.
 */
const valueOf = ({ appDir, file, node, readText }) => {
  const value = withoutWrapper({ node })
  if (ts.isPropertyAccessExpression(value)) {
    const owner = valueOf({ appDir, file, node: value.expression, readText })
    if (owner === null || !ts.isObjectLiteralExpression(owner.node)) return null
    const members = [...owner.node.properties].filter(
      ({ name }) => name?.text === value.name.text
    )
    const [member] = members
    return members.length === 1 &&
      ts.isPropertyAssignment(member) &&
      !owner.node.properties.some(ts.isSpreadAssignment)
      ? valueOf({ appDir, file: owner.file, node: member.initializer, readText })
      : null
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

// The property that decides the status, or null when none does for sure: a
// spread or a computed key written after it may replace it.
const statusOf = ({ init }) => {
  const properties = [...init.properties]
  const at = properties.findLastIndex(({ name }) => name?.text === STATUS_KEY)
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
  return ts.isPropertyAssignment(property) ? property.initializer : null
}

const returnsSomewhere = ({ node }) =>
  everyNode({ node }).some(ts.isReturnStatement)

// `return new NextResponse(body, { status: 403 })`, the only return of the
// untrusted branch and its last statement.
const refuses = ({ appDir, branch, file, readText }) => {
  const statements = ts.isBlock(branch) ? [...branch.statements] : [branch]
  const last = statements.at(-1)
  const response = last && ts.isReturnStatement(last) ? last.expression : null
  const init =
    response && ts.isNewExpression(response) ? response.arguments?.[1] : null
  if (
    !init ||
    !ts.isObjectLiteralExpression(init) ||
    !RESPONSE_CLASSES.includes(response.expression.getText()) ||
    statements.slice(0, -1).some((node) => returnsSomewhere({ node }))
  ) {
    return false
  }
  const status = statusOf({ init })
  const value =
    status === null ? null : valueOf({ appDir, file, node: status, readText })
  return (
    value !== null &&
    ts.isNumericLiteral(value.node) &&
    Number(value.node.text) === FORBIDDEN_STATUS
  )
}

// The statements of the function Next.js runs: the export named after its
// file, `middleware` in middleware.ts and `proxy` in proxy.ts.
const entryStatementsOf = ({ file }) => {
  const entry = posix.parse(file.fileName).name
  const body = file.statements
    .filter((statement) => isExported({ statement }))
    .flatMap((statement) => declarationsOf({ statement }))
    .find(({ name }) => name.getText() === entry)?.initializer?.body
  return body !== undefined && ts.isBlock(body) ? [...body.statements] : []
}

const refusesUntrusted = ({ appDir, file, readText }) => {
  const statements = entryStatementsOf({ file })
  const names = statements.map((statement) => trustedNameOf({ statement }))
  const read = names.findIndex((name) => name !== null)
  if (read === -1) return false
  const test = statements.findIndex(
    (statement, index) =>
      index > read &&
      ts.isIfStatement(statement) &&
      statement.expression.getText() === `!${names[read]}`
  )
  return (
    test !== -1 &&
    !statements.slice(0, test).some((node) => returnsSomewhere({ node })) &&
    refuses({
      appDir,
      branch: statements[test].thenStatement,
      file,
      readText
    })
  )
}

// What the middleware at `path`, in the app at `appDir`, lacks to hold the
// origin lock; none when it holds it.
export const findOriginLockGaps = ({ appDir, path, readText }) => {
  const source = readText({ path })
  if (source === null) return [ORIGIN_LOCK_GAP.UNREADABLE]
  const file = parseSource({ path, source })
  const missing = [
    importsOf({ file }).some(({ local }) => local === GUARD_NAME)
      ? null
      : ORIGIN_LOCK_GAP.NO_IMPORT,
    everyNode({ node: file }).some((node) => isGuardCall({ node }))
      ? null
      : ORIGIN_LOCK_GAP.NO_CALL
  ].filter((gap) => gap !== null)
  if (missing.length > 0) return missing
  return refusesUntrusted({ appDir, file, readText })
    ? []
    : [ORIGIN_LOCK_GAP.NO_REFUSAL]
}
