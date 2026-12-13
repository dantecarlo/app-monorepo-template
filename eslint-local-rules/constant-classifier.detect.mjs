// ---------------------------------------------------------------------------
// constant-classifier.detect — the one answer local/constant-placement and
// local/constant-case share for a module-scope `const` (harness/lint-rules
// LINT-06, LINT-07): is its value a constant, a value made at run time, or a
// function?
//
// The owner's decisions (2026-12-03, 2026-12-04 option C, 2026-12-05 09:01):
// - a constant is a data literal, a literal that holds a call, an alias of a
//   constant, an expression of constants, a path built from constants and
//   import.meta.url, or a Set or Map whose every argument is a constant;
// - a call result and a property of a call result are made at run time;
// - a function, and an object or array that holds a function anywhere, are
//   behaviour, never a constant.
// ---------------------------------------------------------------------------

import {
  ALL_CAPS,
  CONSTANT_GLOBALS,
  CONSTANT_IDENTIFIERS,
  CONSTANT_MODULE,
  ENUM_NAME,
  FUNCTION_TYPES,
  PURE_CALLS,
  PURE_CONSTRUCTORS,
  TRANSPARENT_TYPES,
  VERDICT
} from './constant-classifier.constant.mjs'

// `name` or `object.name` of a callee, or null for any other shape.
const calleeName = ({ callee }) => {
  if (callee.type === 'Identifier') return callee.name
  const isNamedMember =
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'Identifier' &&
    callee.property.type === 'Identifier'
  return isNamedMember ? `${callee.object.name}.${callee.property.name}` : null
}

const rootOf = ({ node }) =>
  node.type === 'MemberExpression' ? rootOf({ node: node.object }) : node

const isImportMeta = ({ node }) =>
  node.type === 'MemberExpression' && node.object.type === 'MetaProperty'

// The verdict of a whole list: a function anywhere makes it behaviour; any
// value made at run time makes it one; otherwise a constant.
const verdictOfAll = ({ nodes, verdictOf }) => {
  const verdicts = nodes
    .filter((node) => node !== null)
    .map((node) =>
      classifyValue({
        node: node.type === 'SpreadElement' ? node.argument : node,
        verdictOf
      })
    )
  if (verdicts.includes(VERDICT.FUNCTION)) return VERDICT.FUNCTION
  return verdicts.includes(VERDICT.RUNTIME) ? VERDICT.RUNTIME : VERDICT.CONSTANT
}

// A literal holds calls and runtime values and stays a constant (option C),
// unless it holds a function.
const literalVerdict = ({ nodes, verdictOf }) =>
  verdictOfAll({ nodes, verdictOf }) === VERDICT.FUNCTION
    ? VERDICT.FUNCTION
    : VERDICT.CONSTANT

const memberVerdict = ({ node, verdictOf }) => {
  if (isImportMeta({ node })) return VERDICT.CONSTANT
  const isKeyConstant =
    !node.computed ||
    verdictOfAll({ nodes: [node.property], verdictOf }) === VERDICT.CONSTANT
  if (!isKeyConstant) return VERDICT.RUNTIME
  const root = rootOf({ node })
  if (root.type !== 'Identifier') return VERDICT.RUNTIME
  if (CONSTANT_GLOBALS.has(root.name)) return VERDICT.CONSTANT
  return verdictOf({ name: root.name }) === VERDICT.CONSTANT
    ? VERDICT.CONSTANT
    : VERDICT.RUNTIME
}

const callVerdict = ({ node, verdictOf }) => {
  const name = calleeName({ callee: node.callee })
  if (name === 'Object.freeze' && node.arguments.length === 1) {
    return classifyValue({ node: node.arguments[0], verdictOf })
  }
  return PURE_CALLS.has(name) &&
    verdictOfAll({ nodes: node.arguments, verdictOf }) === VERDICT.CONSTANT
    ? VERDICT.CONSTANT
    : VERDICT.RUNTIME
}

const classifierByType = {
  ArrayExpression: ({ node, verdictOf }) =>
    literalVerdict({ nodes: node.elements, verdictOf }),
  BinaryExpression: ({ node, verdictOf }) =>
    verdictOfAll({ nodes: [node.left, node.right], verdictOf }),
  CallExpression: callVerdict,
  ConditionalExpression: ({ node, verdictOf }) =>
    verdictOfAll({
      nodes: [node.test, node.consequent, node.alternate],
      verdictOf
    }),
  Identifier: ({ node, verdictOf }) =>
    CONSTANT_IDENTIFIERS.has(node.name)
      ? VERDICT.CONSTANT
      : verdictOf({ name: node.name }),
  Literal: () => VERDICT.CONSTANT,
  LogicalExpression: ({ node, verdictOf }) =>
    verdictOfAll({ nodes: [node.left, node.right], verdictOf }),
  MemberExpression: memberVerdict,
  NewExpression: ({ node, verdictOf }) =>
    node.callee.type === 'Identifier' &&
    PURE_CONSTRUCTORS.has(node.callee.name) &&
    verdictOfAll({ nodes: node.arguments, verdictOf }) === VERDICT.CONSTANT
      ? VERDICT.CONSTANT
      : VERDICT.RUNTIME,
  ObjectExpression: ({ node, verdictOf }) =>
    node.properties.some(
      (property) => property.type === 'Property' && property.method
    )
      ? VERDICT.FUNCTION
      : literalVerdict({
          nodes: node.properties.map((property) =>
            property.type === 'Property' ? property.value : property
          ),
          verdictOf
        }),
  TaggedTemplateExpression: ({ node, verdictOf }) =>
    calleeName({ callee: node.tag }) === 'String.raw'
      ? verdictOfAll({ nodes: node.quasi.expressions, verdictOf })
      : VERDICT.RUNTIME,
  TemplateLiteral: ({ node, verdictOf }) =>
    verdictOfAll({ nodes: node.expressions, verdictOf }),
  UnaryExpression: ({ node, verdictOf }) =>
    verdictOfAll({ nodes: [node.argument], verdictOf })
}

/**
 * The verdict for a value node: VERDICT.CONSTANT, VERDICT.RUNTIME or
 * VERDICT.FUNCTION. `verdictOf({ name })` answers for a module-scope name.
 */
export const classifyValue = ({ node, verdictOf }) => {
  if (node === null || node === undefined) return VERDICT.RUNTIME
  if (TRANSPARENT_TYPES.has(node.type)) {
    return classifyValue({ node: node.expression, verdictOf })
  }
  if (FUNCTION_TYPES.has(node.type)) return VERDICT.FUNCTION
  const byType = classifierByType[node.type]
  return byType === undefined ? VERDICT.RUNTIME : byType({ node, verdictOf })
}

// The verdict an import brings: a constant from a constant file, or a name
// spelled ALL_CAPS or as an enum; anything else is not known to be one.
const importVerdict = ({ specifier, source }) =>
  CONSTANT_MODULE.test(source) ||
  ALL_CAPS.test(specifier.local.name) ||
  ENUM_NAME.test(specifier.local.name)
    ? VERDICT.CONSTANT
    : VERDICT.RUNTIME

const declarationsOf = ({ statement }) =>
  statement.type === 'ExportNamedDeclaration' && statement.declaration !== null
    ? [statement.declaration]
    : [statement]

/**
 * Every module-scope `const` with a plain name, in source order, with its
 * verdict, and the resolver the classifier reads names through.
 */
export const classifyModule = ({ program }) => {
  const verdicts = new Map()
  const verdictOf = ({ name }) => verdicts.get(name) ?? VERDICT.RUNTIME
  program.body
    .filter((statement) => statement.type === 'ImportDeclaration')
    .forEach((statement) =>
      statement.specifiers.forEach((specifier) =>
        verdicts.set(
          specifier.local.name,
          importVerdict({ source: statement.source.value, specifier })
        )
      )
    )
  const constants = program.body
    .flatMap((statement) => declarationsOf({ statement }))
    .flatMap((declaration) => {
      if (declaration.type === 'FunctionDeclaration' && declaration.id) {
        verdicts.set(declaration.id.name, VERDICT.FUNCTION)
        return []
      }
      if (declaration.type !== 'VariableDeclaration') return []
      return declaration.declarations
        .filter(() => declaration.kind === 'const')
        .filter((declarator) => declarator.id.type === 'Identifier')
        .map((declarator) => {
          const verdict = classifyValue({ node: declarator.init, verdictOf })
          verdicts.set(declarator.id.name, verdict)
          return { declaration, declarator, verdict }
        })
    })
  return { constants, verdictOf }
}
