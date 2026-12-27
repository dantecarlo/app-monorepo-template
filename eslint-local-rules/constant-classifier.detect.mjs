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
//   behaviour, never a constant (2026-12-13 10:24, option B);
// - a value read from a JSON import is fixed, and a `declare const`, which
//   holds no value, has no verdict (2026-12-13 11:29).
//
// An import is judged by its name, since its module is not read here: by
// LINT-07 a camelCase or PascalCase one is behaviour and an ALL_CAPS one a
// constant, so an object of imported functions is behaviour too.
// ---------------------------------------------------------------------------

import {
  ALL_CAPS,
  BEHAVIOUR_NAME,
  CONSTANT_GLOBALS,
  CONSTANT_IDENTIFIERS,
  CONSTANT_MODULE,
  ENUM_NAME,
  FUNCTION_TYPES,
  JSON_MODULE,
  MUTATING_METHODS,
  NON_CHILD_KEYS,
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

// An operator makes a value out of the ones it reads, never the function it
// reads: it is a constant when they all are, and made at run time otherwise.
const computedVerdict = ({ nodes, verdictOf }) =>
  verdictOfAll({ nodes, verdictOf }) === VERDICT.CONSTANT
    ? VERDICT.CONSTANT
    : VERDICT.RUNTIME

// A choice gives one of its branches, a function when one is a function.
const chosenVerdict = ({ branches, test, verdictOf }) => {
  const verdict = verdictOfAll({ nodes: branches, verdictOf })
  return verdict === VERDICT.CONSTANT
    ? computedVerdict({ nodes: [test], verdictOf })
    : verdict
}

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
    computedVerdict({ nodes: [node.left, node.right], verdictOf }),
  CallExpression: callVerdict,
  ConditionalExpression: ({ node, verdictOf }) =>
    chosenVerdict({
      branches: [node.consequent, node.alternate],
      test: node.test,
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
      ? computedVerdict({ nodes: node.quasi.expressions, verdictOf })
      : VERDICT.RUNTIME,
  TemplateLiteral: ({ node, verdictOf }) =>
    computedVerdict({ nodes: node.expressions, verdictOf }),
  UnaryExpression: ({ node, verdictOf }) =>
    computedVerdict({ nodes: [node.argument], verdictOf })
}

/**
 * The verdict for a value node: VERDICT.CONSTANT, VERDICT.RUNTIME or
 * VERDICT.FUNCTION. `verdictOf({ name })` answers for a module-scope name.
 */
// The value a wrapper holds, read through `as`, `satisfies`, a type
// assertion, `!`, parentheses and an optional chain: the one reading of a
// value the classifier and the rules that ask it share.
export const heldValueOf = ({ node }) =>
  node && TRANSPARENT_TYPES.has(node.type) ? heldValueOf({ node: node.expression }) : node

// The other way: the outermost wrapper that holds `node`, where its value
// stands in the code around it.
export const wrapperStandOf = ({ node }) =>
  node.parent && TRANSPARENT_TYPES.has(node.parent.type) && node.parent.expression === node
    ? wrapperStandOf({ node: node.parent })
    : node

export const classifyValue = ({ node, verdictOf }) => {
  const value = heldValueOf({ node })
  if (value === null || value === undefined) return VERDICT.RUNTIME
  if (FUNCTION_TYPES.has(value.type)) return VERDICT.FUNCTION
  const byType = classifierByType[value.type]
  return byType === undefined ? VERDICT.RUNTIME : byType({ node: value, verdictOf })
}

// The verdict an import brings, by its module and its name: a constant from a
// constant file or a JSON module, or a name spelled ALL_CAPS or as an enum;
// behaviour for any other camelCase or PascalCase name; and nothing known of
// a name in neither case.
const importVerdict = ({ specifier, source }) => {
  const { name } = specifier.local
  if (
    CONSTANT_MODULE.test(source) ||
    JSON_MODULE.test(source) ||
    ALL_CAPS.test(name) ||
    ENUM_NAME.test(name)
  ) {
    return VERDICT.CONSTANT
  }
  return BEHAVIOUR_NAME.test(name) ? VERDICT.FUNCTION : VERDICT.RUNTIME
}

const childrenOf = ({ node }) =>
  Object.entries(node)
    .filter(([key]) => !NON_CHILD_KEYS.has(key))
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value?.type === 'string')

const nodesOf = ({ node }) => [
  node,
  ...childrenOf({ node }).flatMap((child) => nodesOf({ node: child }))
]

// The name a write reaches through: `X.y = …`, `X[k] += …`, `X.y++`,
// `delete X.y`, `X.push(…)`, `Object.assign(X, …)`.
const writtenRoot = ({ node }) => {
  if (node.type === 'AssignmentExpression' || node.type === 'UpdateExpression') {
    const target = node.type === 'AssignmentExpression' ? node.left : node.argument
    return target.type === 'MemberExpression' ? rootOf({ node: target }) : null
  }
  if (node.type === 'UnaryExpression' && node.operator === 'delete') {
    return node.argument.type === 'MemberExpression'
      ? rootOf({ node: node.argument })
      : null
  }
  if (node.type !== 'CallExpression') return null
  const { callee } = node
  if (calleeName({ callee }) === 'Object.assign') {
    return node.arguments[0] === undefined
      ? null
      : rootOf({ node: node.arguments[0] })
  }
  return callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier' &&
    MUTATING_METHODS.has(callee.property.name)
    ? rootOf({ node: callee.object })
    : null
}

// Every name the module writes into after binding it: its state.
const mutatedNamesOf = ({ program }) =>
  new Set(
    nodesOf({ node: program })
      .map((node) => writtenRoot({ node }))
      .filter((root) => root?.type === 'Identifier')
      .map(({ name }) => name)
  )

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
  const mutated = mutatedNamesOf({ program })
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
      // A `declare const` holds no value, only a type, so it has no verdict
      // (the owner, 2026-12-13 11:29).
      if (declaration.declare === true) return []
      return declaration.declarations
        .filter(() => declaration.kind === 'const')
        .filter((declarator) => declarator.id.type === 'Identifier')
        .filter((declarator) => declarator.init !== null)
        .map((declarator) => {
          const value = classifyValue({ node: declarator.init, verdictOf })
          const verdict =
            value === VERDICT.CONSTANT && mutated.has(declarator.id.name)
              ? VERDICT.RUNTIME
              : value
          verdicts.set(declarator.id.name, verdict)
          return { declaration, declarator, verdict }
        })
    })
  return { constants, verdictOf }
}
