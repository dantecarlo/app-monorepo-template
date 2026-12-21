// ---------------------------------------------------------------------------
// single-object-params.detect — whether a function's positional parameters
// are dictated by its caller (harness/lint-rules LINT-09).
//
// A function's signature is dictated, so it may take positional parameters,
// when it is:
// - handed to a call whose callee dictates it: a language method (`map`,
//   `then`, `replace`, `on`…), a timer, a test function, a `new Promise`;
// - the value of a JSX attribute;
// - handed to, typed by, or returned to something a package exports: an
//   argument (or a value nested in an object or array argument) of a call
//   rooted at a package import, the initializer of a binding typed by a
//   package type (a TypeScript annotation or a JSDoc `@type {import('pkg')}`),
//   or a function another dictated function returns;
// - bound to a name whose every use is one of those places;
// - a type predicate or a setter, whose one parameter the language gives it;
// - an export its framework reads by name from its route file.
// Which file may import a package is local/dependency-seam's: an import
// outside its seam is refused there, so a package import here is in its seam.
// ---------------------------------------------------------------------------

import { isFrameworkName } from './constant-rules.detect.mjs'
import {
  DICTATING_CONSTRUCTORS,
  DICTATING_FUNCTIONS,
  DICTATING_METHODS,
  FUNCTION_TYPES,
  JSDOC_PACKAGE_TYPE,
  RELATIVE_SOURCE,
  TRANSPARENT,
  VENDOR_STAND_IN
} from './single-object-params.constant.mjs'

export const isVendorStandIn = ({ path }) =>
  VENDOR_STAND_IN.test(path.replaceAll('\\', '/'))

// Whether a module is ours, whose signatures dictate nothing: a relative or
// aliased path, or a workspace package (`@app/*`).
const isOwnSource = ({ source }) =>
  RELATIVE_SOURCE.test(source) || source.startsWith('@app/')

// The local names a file imports from a package that is not ours.
export const packageImportsOf = ({ program }) =>
  new Set(
    program.body
      .filter((statement) => statement.type === 'ImportDeclaration')
      .filter(({ source }) => !isOwnSource({ source: source.value }))
      .flatMap(({ specifiers }) => specifiers.map(({ local }) => local.name))
  )

const rootName = ({ node }) => {
  if (node.type === 'Identifier') return node.name
  if (node.type === 'MemberExpression') return rootName({ node: node.object })
  if (node.type === 'CallExpression') return rootName({ node: node.callee })
  return TRANSPARENT.has(node.type) ? rootName({ node: node.expression }) : null
}

// The identifier a callee is rooted at: `client` of `client.auth.on(…)`.
const rootIdentifier = ({ node }) => {
  if (node.type === 'Identifier') return node
  if (node.type === 'MemberExpression') return rootIdentifier({ node: node.object })
  if (node.type === 'CallExpression') return rootIdentifier({ node: node.callee })
  return TRANSPARENT.has(node.type) ? rootIdentifier({ node: node.expression }) : null
}

// The variable a name is bound to where `scope` sees it, or null.
export const variableNamed = ({ name, scope }) =>
  scope === null
    ? null
    : (scope.set.get(name) ?? variableNamed({ name, scope: scope.upper }))

// Whether a callee is rooted at a binding annotated with a package's type, so
// the call is that package's (the owner, 2026-12-13 11:29): the binding of
// `const client: SupabaseClient = …` makes `client.auth.onAuthStateChange(cb)`
// dictate `cb`'s signature.
const isRootPackageTyped = ({ callee, context, imports }) => {
  const root = rootIdentifier({ node: callee })
  if (root === null) return false
  const variable = variableNamed({
    name: root.name,
    scope: context.sourceCode.getScope(root)
  })
  const declarator = variable?.defs[0]?.node
  return (
    declarator?.type === 'VariableDeclarator' &&
    isPackageTyped({ declarator, imports, sourceCode: context.sourceCode })
  )
}

const callDictates = ({ call, context, imports }) => {
  const { callee } = call
  if (call.type === 'NewExpression') {
    return (
      (callee.type === 'Identifier' && DICTATING_CONSTRUCTORS.has(callee.name)) ||
      imports.has(rootName({ node: callee }))
    )
  }
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier' &&
    DICTATING_METHODS.has(callee.property.name)
  ) {
    return true
  }
  const root = rootName({ node: callee })
  return (
    DICTATING_FUNCTIONS.has(root) ||
    imports.has(root) ||
    isRootPackageTyped({ callee, context, imports })
  )
}

// Whether a type annotation or a JSDoc names a package type.
const isPackageTyped = ({ declarator, imports, sourceCode }) => {
  const annotation = declarator.id.typeAnnotation?.typeAnnotation
  if (annotation?.type === 'TSTypeReference') {
    const name = annotation.typeName
    const root = name.type === 'TSQualifiedName' ? rootOfQualified({ name }) : name.name
    if (imports.has(root)) return true
  }
  const statement =
    declarator.parent.parent?.type === 'ExportNamedDeclaration'
      ? declarator.parent.parent
      : declarator.parent
  return sourceCode
    .getCommentsBefore(statement)
    .some(({ value }) => {
      const match = value.match(JSDOC_PACKAGE_TYPE)
      return match !== null && !isOwnSource({ source: match.groups.source })
    })
}

const rootOfQualified = ({ name }) =>
  name.type === 'TSQualifiedName' ? rootOfQualified({ name: name.left }) : name.name

/**
 * Whether `node` (a function, or an object holding one, or a reference to
 * one) sits where its caller dictates the function's signature. `seen` stops
 * a name whose uses lead back to itself.
 */
export const isDictatedPlace = ({ context, imports, node, seen = new Set() }) => {
  const { parent } = node
  if (parent === undefined || parent === null) return false
  const climb = () =>
    isDictatedPlace({ context, imports, node: parent, seen })
  if (TRANSPARENT.has(parent.type)) return climb()
  if (parent.type === 'CallExpression' || parent.type === 'NewExpression') {
    return (
      parent.arguments.includes(node) &&
      callDictates({ call: parent, context, imports })
    )
  }
  if (parent.type === 'JSXExpressionContainer') {
    return parent.parent?.type === 'JSXAttribute'
  }
  if (parent.type === 'Property') return parent.value === node && climb()
  if (parent.type === 'ObjectExpression' || parent.type === 'ArrayExpression') {
    return climb()
  }
  if (parent.type === 'ReturnStatement') {
    const owner = context.sourceCode
      .getAncestors(parent)
      .findLast(({ type }) => FUNCTION_TYPES.has(type))
    return owner !== undefined && isDictatedFunction({ context, imports, node: owner, seen })
  }
  if (FUNCTION_TYPES.has(parent.type) && parent.body === node) {
    return isDictatedFunction({ context, imports, node: parent, seen })
  }
  if (parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') {
    return isDictatedClass({
      context,
      imports,
      node: parent.parent.parent,
      seen
    })
  }
  if (parent.type === 'VariableDeclarator' && parent.init === node) {
    return isDictatedBinding({ context, declarator: parent, imports, seen })
  }
  return false
}

// A class whose methods mirror another's: one that extends a package's
// class, or one standing where its caller dictates its shape (a class a
// `vi.mock` factory returns).
const isDictatedClass = ({ context, imports, node, seen }) => {
  if (node.superClass && imports.has(rootName({ node: node.superClass }))) {
    return true
  }
  if (node.type === 'ClassExpression') {
    return isDictatedPlace({ context, imports, node, seen })
  }
  return node.id !== null && usesAreDictated({ context, imports, node, seen })
}

const isDictatedBinding = ({ context, declarator, imports, seen }) => {
  if (declarator.id.type !== 'Identifier') return false
  if (
    isFrameworkName({
      name: declarator.id.name,
      path: context.filename,
      program: context.sourceCode.ast
    }) ||
    isPackageTyped({ declarator, imports, sourceCode: context.sourceCode })
  ) {
    return true
  }
  if (seen.has(declarator)) return false
  seen.add(declarator)
  const [variable] = context.sourceCode.getDeclaredVariables(declarator)
  const uses = (variable?.references ?? []).filter(({ init }) => init !== true)
  return (
    uses.length > 0 &&
    uses.every(({ identifier }) =>
      isDictatedPlace({ context, imports, node: identifier, seen })
    )
  )
}

// A type predicate (`value is T`, `asserts value`) names its parameter: the
// language dictates one positional parameter.
const isTypePredicate = ({ node }) =>
  node.returnType?.typeAnnotation?.type === 'TSTypePredicate'

// A setter, of an object or of a class, takes the value assigned to it.
const isSetter = ({ node }) =>
  node.parent?.kind === 'set' && node.parent.value === node

export const isDictatedFunction = ({ context, imports, node, seen = new Set() }) =>
  isTypePredicate({ node }) ||
  isSetter({ node }) ||
  isDictatedPlace({ context, imports, node, seen }) ||
  (node.type === 'FunctionDeclaration' &&
    node.id !== null &&
    usesAreDictated({ context, imports, node, seen }))

const usesAreDictated = ({ context, imports, node, seen }) => {
  const [variable] = context.sourceCode.getDeclaredVariables(node)
  const uses = variable?.references ?? []
  return (
    uses.length > 0 &&
    uses.every(({ identifier }) =>
      isDictatedPlace({ context, imports, node: identifier, seen })
    )
  )
}

// A parameter list of one object: empty, or one destructured object with or
// without a default.
export const takesOneObject = ({ params }) =>
  params.length === 0 ||
  (params.length === 1 &&
    (params[0].type === 'ObjectPattern' ||
      (params[0].type === 'AssignmentPattern' &&
        params[0].left.type === 'ObjectPattern')))

// The names a call would pass in the object: each parameter's own name.
export const parameterNames = ({ params }) =>
  params.map((param) => {
    if (param.type === 'Identifier') return param.name
    if (param.type === 'AssignmentPattern' && param.left.type === 'Identifier') {
      return param.left.name
    }
    if (param.type === 'RestElement' && param.argument.type === 'Identifier') {
      return param.argument.name
    }
    return 'value'
  })
